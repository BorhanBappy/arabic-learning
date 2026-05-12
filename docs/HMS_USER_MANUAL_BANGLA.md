# HMS সম্পূর্ণ ব্যবহারকারী ম্যানুয়াল (User Manual)

**হাসপাতাল ম্যানেজমেন্ট সিস্টেম — বিস্তারিত মডিউল গাইড**
ভাষা: বাংলা | তারিখ: ২০২৬-০৫-১২

---

## সূচিপত্র

- [ভূমিকা ও সিস্টেম আর্কিটেকচার](#ভূমিকা)
- [পারমিশন (Permission) সিস্টেম](#পারমিশন-সিস্টেম)
- [GeneralConfig ও মাস্টার ডেটা](#generalconfig-ও-মাস্টার-ডেটা)
- [১. ACARE — আউটপেশেন্ট কেয়ার](#১-acare-মডিউল)
- [২. PCARE — ক্লিনিকাল ওয়ার্কস্পেস](#২-pcare-মডিউল)
- [৩. EMERG — জরুরি বিভাগ](#৩-emerg-মডিউল)
- [৪. PAMS — ভর্তি ব্যবস্থাপনা](#৪-pams-মডিউল)
- [৫. WBM — Ward ও Bed ম্যানেজমেন্ট](#৫-wbm-মডিউল)
- [৬. ডুপ্লিকেট ফিচার বিশ্লেষণ — BedStatus কেন PCARE-তে?](#৬-ডুপ্লিকেট-ফিচার-বিশ্লেষণ)
- [৭. মাস্টার ডেটা সেটআপের সঠিক ক্রম](#৭-মাস্টার-ডেটা-সেটআপের-ক্রম)

---

## ভূমিকা

HMS (Hospital Management System) একটি .NET 8 MVC ভিত্তিক সিস্টেম যা EF Core 8, SQL Server, Autofac DI, Serilog লগিং এবং Cookie+JWT অথেনটিকেশন ব্যবহার করে। সিস্টেমে নিম্নলিখিত মূল মডিউল রয়েছে:

| মডিউল | পূর্ণরূপ | উদ্দেশ্য |
|--------|----------|----------|
| ACARE | Ambulatory Care | বহির্বিভাগ — রেজিস্ট্রেশন, অ্যাপয়েন্টমেন্ট, বিলিং |
| PCARE | Patient Care | ক্লিনিকাল কাজ — কনসালটেশন, প্রেসক্রিপশন, ভাইটাল |
| EMERG | Emergency | জরুরি বিভাগ — আগমন, ট্রায়াজ, বে, ডিসপোজিশন |
| PAMS | Patient Admission Mgmt | ভর্তি পাইপলাইন — অনুরোধ থেকে সক্রিয় ভর্তি |
| WBM | Ward & Bed Mgmt | ওয়ার্ড, রুম, বেড ইউনিট ব্যবস্থাপনা |
| FACILITY | Infrastructure | শারীরিক অবকাঠামো (এনটিটি স্তর) |
| RBAC | Permission | রোল-পারমিশন কন্ট্রোল |

প্রতিটি মডিউল `HMS.Web/Areas/<MOD>/` ফোল্ডারে রয়েছে — Controllers, Models, Views ভাগে।

---

## পারমিশন সিস্টেম

### আর্কিটেকচার

HMS-এ **RBAC (Role-Based Access Control)** ব্যবহার হয়। অবস্থান: [HMS.Rbac/](../HMS.Rbac/)

**মূল এনটিটি:**
- `RbacPermission` — পারমিশন সংজ্ঞা (Id, Name, Slug, HttpMethod, HttpPath, IsActive)
- `RbacRolePermission` — রোল ↔ পারমিশন (Many-to-Many)
- `RbacUserPermission` — ইউজার ↔ পারমিশন (সরাসরি)
- `ApplicationUser`, `ApplicationRole`, `ApplicationUserRole`

### পারমিশন স্ট্রিং ফরম্যাট

পারমিশন স্ট্রিং স্ল্যাগ আকারে: `Permissions.Conf.<FeatureName>` বা `Permissions.<Module>.<Action>`

ফাইল: [HMS.Common/Values/Permissions.cs](../HMS.Common/Values/Permissions.cs)

**উদাহরণ পারমিশন স্ট্রিং:**

| পারমিশন কন্সট্যান্ট | আসল স্ল্যাগ |
|---------------------|--------------|
| `Permissions.Settings.BedStatusConfiguration` | `Permissions.Conf.BedStatus` |
| `Permissions.Settings.BedGenderConfiguration` | `Permissions.Conf.BedGender` |
| `Permissions.Settings.BedTypeConfiguration` | `Permissions.Conf.BedType` |
| `Permissions.Settings.PatientTypeConfiguration` | `Permissions.Conf.PatientType` |
| `Permissions.Settings.IdentityTypeConfiguration` | `Permissions.Conf.IdentityType` |
| `Permissions.Settings.PrefixConfiguration` | `Permissions.Conf.Prefix` |
| `Permissions.Settings.DiseaseConfiguration` | `Permissions.Conf.Disease` |
| `Permissions.Settings.MedicineInformationConfiguration` | `Permissions.Conf.MedicineInformation` |
| `Permissions.Settings.PatientAdmissionConfiguration` | `Permissions.Conf.PatientAdmission` |
| `Permissions.Settings.TimeSlotConfiguration` | `Permissions.Conf.TimeSlot` |
| `Permissions.PreRegistration.ListView` | `Permissions.PreReg.ListView` |
| `Permissions.PreRegistration.AddEdit` | `Permissions.PreReg.AddEdit` |
| `Permissions.PreRegistration.Delete` | `Permissions.PreReg.Delete` |
| `Permissions.Invoice.ListView` | `Permissions.Invoice.ListView` |
| `Permissions.Invoice.AddEdit` | `Permissions.Invoice.AddEdit` |
| `Permissions.Invoice.Delete` | `Permissions.Invoice.Delete` |

### পারমিশন কীভাবে কাজ করে

```
ইউজার লগইন → Role পায় → Role থেকে Permission পায় → কন্ট্রোলার অ্যাকশনে [Authorize(Permissions.X)] চেক
```

**দুই ধরনের অথোরাইজেশন অ্যাট্রিবিউট:**
1. `[Authorize(Permissions.Settings.XConfiguration)]` — নির্দিষ্ট পারমিশন স্ল্যাগ চেক
2. `[CustomAuthorize]` — কাস্টম মিডলওয়্যার (HTTP path/method ভিত্তিক)

### একজন এডমিন কীভাবে রোল ও পারমিশন সেট করবেন

১. **Settings → UserRoles → Add** → নতুন রোল তৈরি (যেমন "Ward Manager", "ED Nurse", "Admission Officer")
২. **Settings → UserRoles → Edit → Permissions** → রোলে পারমিশন অ্যাসাইন
৩. **Settings → Users → Edit → Roles** → ইউজারকে রোল অ্যাসাইন
৪. ইউজার লগইন করলে সমস্ত পারমিশন স্বয়ংক্রিয়ভাবে কার্যকর

---

## GeneralConfig ও মাস্টার ডেটা

### GeneralConfig কী?

`GeneralConfig` একটি **কী-ভ্যালু লুকআপ টেবিল** যা ছোট ছোট ড্রপডাউন মাস্টার ডেটা একসাথে রাখে। প্রতিটি এন্ট্রিতে থাকে:

```csharp
public class GeneralConfig {
    Guid Id;
    string ConfigKey;    // যেমন "BedStatus", "BedGender", "Prefix"
    string ConfigValue;  // যেমন "Available", "Male", "Dr."
    int? StatusFlag;
    Guid? CompanyId;
}
```

ফাইল: [HMS.Entities/GeneralConfig.cs](../HMS.Entities/GeneralConfig.cs)
সার্ভিস: [HMS.Services/GeneralConfigService.cs](../HMS.Services/GeneralConfigService.cs)

### EnumGeneralConfigKey

ফাইল: [HMS.Common/Values/EnumGeneralConfigKey.cs](../HMS.Common/Values/EnumGeneralConfigKey.cs)

| Enum কী | মান | কী ভ্যালু (typical) |
|---------|-----|---------------------|
| Prefix | ১ | Dr., Mr., Mrs., Ms. |
| IdentityType | ২ | NID, Passport, Birth Certificate |
| AddressType | ৩ | Home, Office, Permanent |
| PatientType | ৪ | General, VIP, Staff, Insurance |
| ConsentType | ৫ | Surgery, Anesthesia, Research |
| RegRelationship | ৬ | Spouse, Parent, Child |
| BedStatus | ২৮ | Available, Occupied, UnderMaintenance |
| BedGender | ২৯ | Male, Female, Unisex |
| InfectionType | ৩১ | Bacterial, Viral, Fungal |
| InfectionCategory | ৩২ | (হায়ারার্কিক্যাল) |

---

## ১. ACARE মডিউল

**পূর্ণরূপ:** Ambulatory Care (বহির্বিভাগ)
**উদ্দেশ্য:** হাসপাতালের সামনের দরজা — রোগী রেজিস্ট্রেশন, অ্যাপয়েন্টমেন্ট ও বিলিং
**মোট কন্ট্রোলার:** ৩২

### ১.১ ড্যাশবোর্ড

**কন্ট্রোলার:** [AcareDashboardController.cs](../HMS.Web/Areas/ACARE/Controllers/AcareDashboardController.cs)
**অ্যাকশন:** `Index()`
**পারমিশন:** `[Authorize]` (লগইন প্রয়োজন)
**কাজ:** দৈনিক রেজিস্ট্রেশন, অ্যাপয়েন্টমেন্ট, ইনভয়েস KPI দেখায়

---

### ১.২ মাস্টার ডেটা সেটআপ (এডমিন প্রথমে কনফিগার করবেন)

এই ২০+ মাস্টার রোগী রেজিস্ট্রেশন/অ্যাপয়েন্টমেন্টের আগে সেট করা **আবশ্যক**।

#### (১) Prefix — নামের উপসর্গ
- **কন্ট্রোলার:** PrefixController
- **পারমিশন:** `Permissions.Settings.PrefixConfiguration`
- **অ্যাকশন:** Index, Add, Edit, Delete, ActiveInactive, GetPrefixById, IsNameExists
- **ফর্ম ফিল্ড:** ConfigKey, ConfigValue
- **উদাহরণ ভ্যালু:** Dr., Mr., Mrs., Ms., Maj., Prof.

#### (২) IdentityType — পরিচয়পত্র ধরন
- **কন্ট্রোলার:** IdentityTypeController
- **পারমিশন:** `Permissions.Settings.IdentityTypeConfiguration`
- **অ্যাকশন:** Index, Add, Edit, Delete, ActiveInactive, IsNameExists
- **উদাহরণ ভ্যালু:** NID, Passport, Birth Certificate, Driving License

#### (৩) AddressType — ঠিকানার ধরন
- **কন্ট্রোলার:** AddressTypeController
- **পারমিশন:** `Permissions.Settings.AddressTypeConfiguration`
- **উদাহরণ ভ্যালু:** Home, Office, Permanent, Temporary

#### (৪) PatientType — রোগী শ্রেণী
- **কন্ট্রোলার:** PatientTypeController
- **পারমিশন:** `Permissions.Settings.PatientTypeConfiguration`
- **উদাহরণ ভ্যালু:** General, VIP, Staff, Insurance, Corporate

#### (৫) ConsentType — সম্মতিপত্র ধরন
- **কন্ট্রোলার:** ConsentTypeController
- **পারমিশন:** `Permissions.Settings.ConsentTypeConfiguration`
- **উদাহরণ ভ্যালু:** Surgery, Anesthesia, Research, Blood Transfusion

#### (৬) RegRelationship — সম্পর্ক
- **কন্ট্রোলার:** RegRelationshipController
- **পারমিশন:** `Permissions.Settings.RegRelationshipConfiguration`
- **উদাহরণ ভ্যালু:** Spouse, Parent, Child, Sibling

#### (৭) RegisterType, PreRegType, RegTypeCompany — রেজিস্ট্রেশন শ্রেণী
- প্রতিটির আলাদা কন্ট্রোলার ও আলাদা পারমিশন স্ল্যাগ (`Permissions.Settings.*Configuration`)
- ConfigKey + ConfigValue ফর্ম্যাটে

#### (৮) MediaName — যোগাযোগ মাধ্যম
- **কন্ট্রোলার:** MediaNameController
- **পারমিশন:** `Permissions.Settings.MediaNameConfiguration`
- **উদাহরণ ভ্যালু:** Phone, Email, SMS, WhatsApp

#### (৯) Institution — প্রতিষ্ঠান
- **কন্ট্রোলার:** InstitutionController
- **পারমিশন:** `Permissions.Settings.InstitutionConfiguration`
- **ফর্ম ফিল্ড:** Name, Address, Phone, Email, Type, Status

#### (১০) Specialization — চিকিৎসা বিশেষজ্ঞতা
- **কন্ট্রোলার:** SpecilizationController
- **ফর্ম ফিল্ড:** Name, Code, Description
- **উদাহরণ:** Cardiology, Pediatrics, Orthopedics

#### (১১) AppointmentType — অ্যাপয়েন্টমেন্ট ধরন
- **কন্ট্রোলার:** AppointmentTypeController
- **উদাহরণ:** New, Follow-up, Emergency, Consultation

#### (১২) MedicalServiceCategory — সেবা বিভাগ
- **কন্ট্রোলার:** MedicalServiceCategoryController
- **ফর্ম ফিল্ড:** Name, IsAppointmentRequired (চেকবক্স)

#### (১৩) ServiceGroup — সেবা গোষ্ঠী
- **কন্ট্রোলার:** ServiceGroupController
- **ফর্ম ফিল্ড:** Name, Description, EffectivePrice, Items (MedicalServices ও LabTests মাল্টি-সিলেক্ট)

#### (১৪) TimeSlot — সময় স্লট
- **কন্ট্রোলার:** TimeSlotController
- **পারমিশন:** `Permissions.Settings.TimeSlotConfiguration`
- **ফর্ম ফিল্ড:** Code, SlotTime, Status
- **উদাহরণ:** "09:00-09:30", "10:00-10:30"

#### (১৫) ScheduleSlot — সিডিউল স্লট
- **কন্ট্রোলার:** ScheduleSlotController
- **পারমিশন:** `Permissions.Settings.ScheduleSlotConfiguration`
- **ডিপেন্ডেন্সি:** TimeSlot, DoctorSchedule

#### (১৬-১৯) পেমেন্ট মাস্টার

| মাস্টার | কন্ট্রোলার | পারমিশন | উদাহরণ |
|---------|------------|---------|---------|
| PaymentType | PaymentTypeController | `Permissions.Settings.PaymentTypeConfiguration` | Full, Advance, Partial, Due |
| PaymentMethod | PaymentMethodController | `Permissions.Invoice.ListView/AddEdit/Delete` | Cash, Check, Online, bKash |
| CardType | CardTypeController | CustomAuthorize | Visa, Mastercard, Amex, bKash |
| BeneficiaryBank | BeneficiaryBankController | CustomAuthorize | Bank Name, Account#, Branch |

#### (২০) DiscountType + Discount

- **DiscountTypeController** — `Permissions.Settings.DiscountTypeConfiguration` — উদাহরণ: Senior Citizen, Referral, Insurance
- **DiscountController** — `Permissions.Settings.DiscountConfiguration` — ফিল্ড: PatientTypeId, DiscountTypeId, Reason, DiscountValue, IsPercentage, PercentageValue

#### (২১) Chamber — ডাক্তার চেম্বার
- **কন্ট্রোলার:** ChamberController
- **পারমিশন:** CustomAuthorize
- **ফর্ম ফিল্ড:** RoomNo, DepartmentId, DoctorId, Availability, Address
- **ডিপেন্ডেন্সি:** Doctor, Department

---

### ১.৩ অপারেশনাল ফিচার (এডমিন/স্টাফ প্রতিদিন ব্যবহার করবেন)

#### (২২) DoctorRegistration — ডাক্তার রেজিস্ট্রেশন
- **কন্ট্রোলার:** DoctorRegistrationController
- **অ্যাকশন:** Index, Add, Edit, Delete, Details
- **পারমিশন:** CustomAuthorize
- **ডিপেন্ডেন্সি:** Specialization, Institution, Department
- **ফর্ম ফিল্ড:** ডাক্তারের নাম, বিশেষজ্ঞতা, প্রতিষ্ঠান, যোগ্যতা, যোগাযোগ, স্ট্যাটাস

#### (২৩) DoctorSchedule — ডাক্তার সিডিউল
- **কন্ট্রোলার:** DoctorScheduleController
- **অ্যাকশন:** Index, Add, Edit, Delete, ActiveInactive, GetDoctors (বিশেষজ্ঞতা অনুযায়ী)
- **ফর্ম ফিল্ড:** DoctorId, ScheduleDate, StartTime, EndTime

#### (২৪) PreRegistration — প্রি-রেজিস্ট্রেশন
- **কন্ট্রোলার:** PreRegistrationController
- **অ্যাকশন:** Index, Add, Edit, Delete, Details
- **পারমিশন:**
  - List দেখার জন্য: `Permissions.PreRegistration.ListView`
  - যোগ/সম্পাদনার জন্য: `Permissions.PreRegistration.AddEdit`
  - মুছার জন্য: `Permissions.PreRegistration.Delete`
- **ফর্ম ফিল্ড:** FirstName, MiddleName, LastName, BirthDate, Email, Gender, Mobile, PreRegType
- **ব্যবহার:** ওয়াক-ইন রোগী দ্রুত এন্ট্রি (নাম, ফোন, কারণ)

#### (২৫) Registration — সম্পূর্ণ রেজিস্ট্রেশন
- **কন্ট্রোলার:** RegistrationController
- **অ্যাকশন:** Index, Add, AddByPreRegId, Edit, Details, GetPatientById (AJAX), SearchPatients (AJAX), GetVisitHistory (AJAX)
- **পারমিশন:** CustomAuthorize
- **ডিপেন্ডেন্সি:** Prefix, IdentityType, AddressType, PatientType, Division/District/Upazila/Union
- **ফর্ম ফিল্ড (৬ গ্রুপে):**
  1. ডেমোগ্রাফিক্স: FirstName, MiddleName, LastName, NamePrefixId, DOB, Gender
  2. যোগাযোগ: Mobile, Email
  3. পরিচয়: IdentityType, IdentityValue
  4. শ্রেণী: PatientType
  5. ঠিকানা: একাধিক ঠিকানা টাইপ, Division/District/Upazila/Union হায়ারার্কি
  6. সম্মতি: Consent

#### (২৬) DoctorAppointment — অ্যাপয়েন্টমেন্ট বুকিং
- **কন্ট্রোলার:** DoctorAppointmentController
- **অ্যাকশন:** Index (with invoice mapping), Add, Edit, Delete, Calendar, ConfirmAppointment, CancelAppointment, CompleteAppointment, RescheduleAppointment, GetDoctorScheduleSlot, GetAvailability
- **পারমিশন:** CustomAuthorize
- **ডিপেন্ডেন্সি:** Doctor, MedicalService, TimeSlot, ServiceLocationMap, Room/Ward/Unit, BillingItem
- **ফর্ম ফিল্ড:** PatientMRN, DoctorId, AppointmentDate, StartTime, EndTime, MedicalServiceId, Status (Pending/Confirmed/Ongoing/Completed/Cancelled)

#### (২৭) Invoice — বিলিং
- **কন্ট্রোলার:** InvoiceController
- **অ্যাকশন:** Index, Add (with appointmentId pre-fill), Edit, Details, Delete, Print (QR সহ), LoadPaymentTable
- **পারমিশন:** CustomAuthorize
- **AJAX এন্ডপয়েন্ট:** GetMedicalServices, GetDoctor, GetServicesByDoctorAndCategory, GetOpenLabOrdersForPatient, GetDiscountByPatientType
- **ফর্ম ফিল্ড:** AppointmentId, PatientId, MedicalServiceId/ServiceGroupId, Quantity, UnitPrice, DiscountValue, PaymentType (Cash/Bank/Card/eWallet/Due)
- **প্রিন্ট:** QR কোড সহ ইনভয়েস

---

### ১.৪ ACARE ওয়ার্কফ্লো (ব্যবহারকারীর জার্নি)

```
১. ওয়াক-ইন রোগী আসেন
   ↓
২. PreRegistration → নাম, ফোন, কারণ এন্ট্রি
   ↓
৩. Registration → সম্পূর্ণ MRN জেনারেট (AddByPreRegId)
   ↓
৪. DoctorAppointment → স্লট দেখুন → বুকিং
   ↓
৫. Invoice → বিলিং → পেমেন্ট
   ↓
৬. PCARE-তে কনসালটেশনের জন্য টোকেন
```

---

## ২. PCARE মডিউল

**পূর্ণরূপ:** Patient Care (ক্লিনিকাল ওয়ার্কস্পেস)
**উদ্দেশ্য:** ডাক্তার ও নার্সদের ক্লিনিকাল কাজ
**মোট কন্ট্রোলার:** ৫১

### ২.১ মাস্টার ডেটা সেটআপ

#### (১) Complaint — অভিযোগ মাস্টার
- **কন্ট্রোলার:** ComplaintController
- **পারমিশন:** CustomAuthorize
- **অ্যাকশন:** Index, Add, Edit, Details, Delete, ActiveInactive, GetComplaintById
- **ফর্ম ফিল্ড:** ComplaintType, Description
- **উদাহরণ:** Fever, Cough, Chest Pain, Headache

#### (২) Disease — রোগ মাস্টার
- **কন্ট্রোলার:** DiseaseController
- **পারমিশন:** `Permissions.Settings.DiseaseConfiguration`
- **ফর্ম ফিল্ড:** DiseaseName, Description
- **উদাহরণ:** Diabetes, Hypertension, Asthma

#### (৩) Investigation — পরীক্ষা মাস্টার
- **কন্ট্রোলার:** InvestigationController
- **পারমিশন:** `Permissions.Settings.InvestigationConfiguration`
- **অ্যাকশন:** Index, Add, Edit, Delete, ActiveInactive, IsInvestigationNameExists

#### (৪) Dosage — ডোজ ইউনিট
- **কন্ট্রোলার:** DosageController (GeneralConfig ব্যবহার করে, ConfigKey="Dosage")
- **পারমিশন:** CustomAuthorize
- **উদাহরণ ভ্যালু:** mg, ml, tablet, drops, 1-0-1, SOS, HS

#### (৫) GenericType — জেনেরিক মেডিসিন ক্যাটাগরি
- **কন্ট্রোলার:** GenericTypeController
- **পারমিশন:** `Permissions.Settings.GenericTypeConfiguration`
- **উদাহরণ:** Antibiotic, Analgesic, Antacid

#### (৬) MedicineManufacturer — ওষুধ প্রস্তুতকারক
- **কন্ট্রোলার:** MedicineManufacturerController
- **পারমিশন:** `Permissions.Settings.MedicineManufacturerConfiguration`
- **ফর্ম ফিল্ড:** CompanyName, ContactInfo
- **আগে সেট হতে হবে** — MedicineInformation নির্ভর করে এর উপর

#### (৭) MedicineInformation — ওষুধ মাস্টার
- **কন্ট্রোলার:** MedicineInformationController
- **পারমিশন:** `Permissions.Settings.MedicineInformationConfiguration`
- **ডিপেন্ডেন্সি:** GenericType, MedicineManufacturer
- **ফর্ম ফিল্ড:** MedicineName, GenericTypeId, ManufacturerId, Strength, Form (Tablet/Syrup/Injection)

#### (৮) GenericTypeMedicine — জেনেরিক-ওষুধ ম্যাপিং
- **কন্ট্রোলার:** GenericTypeMedicineController
- **পারমিশন:** `Permissions.Settings.GenericTypeMedicineConfiguration`

#### (৯) Vital — ভাইটাল সাইন
- **কন্ট্রোলার:** VitalController
- **পারমিশন:** CustomAuthorize
- **ফর্ম ফিল্ড:** VitalName, VitalUnit, Icon, DisplayOrder, ShowOnQuickEntry, LowerRange, UpperRange
- **উদাহরণ:** Blood Pressure (mmHg), Pulse (bpm), Temperature (°F), SpO2 (%)

#### (১০) Allergy — অ্যালার্জি মাস্টার
- **কন্ট্রোলার:** AllergyController
- **পারমিশন:** CustomAuthorize
- **উদাহরণ:** Penicillin, Shellfish, Dust, Pollen

#### (১১) Immunization — টিকা মাস্টার
- **কন্ট্রোলার:** ImmunizationController
- **পারমিশন:** `Permissions.Settings.ImmunizationConfiguration`
- **উদাহরণ:** BCG, DPT, COVID-19, Hepatitis B

#### (১২) Procedure — প্রসিডিউর মাস্টার
- **কন্ট্রোলার:** ProcedureController
- **পারমিশন:** `Permissions.Settings.ProcedureConfiguration`

#### (১৩) Exercise — থেরাপিউটিক ব্যায়াম
- **কন্ট্রোলার:** ExerciseController
- **পারমিশন:** `[Authorize]`

#### (১৪) Equipment — যন্ত্রপাতি
- **কন্ট্রোলার:** EquipmentController
- **পারমিশন:** `[Authorize]`

#### (১৫) Modality — ইমেজিং/ডায়াগনস্টিক মোডালিটি
- **কন্ট্রোলার:** ModalityController
- **পারমিশন:** CustomAuthorize
- **উদাহরণ:** X-ray, MRI, CT Scan, Ultrasound

#### (১৬) DiagnosisDepartment + DiagnosisTest
- **DiagnosisDepartmentController** — `Permissions.Settings.DiagnosisDepartmentConfiguration` — উদাহরণ: Radiology, Pathology, Cardiology
- **DiagnosisTestController** — `Permissions.Settings.DiagnosisTestConfiguration` — ফিল্ড: TestCode, TestName, DiagnosisDepartmentId, CostCenter

#### (১৭) HealthInsurance — বীমা কোম্পানি
- **কন্ট্রোলার:** HealthInsuranceController
- **পারমিশন:** `Permissions.Settings.HealthInsuranceConfiguration`
- **ফর্ম ফিল্ড:** InsuranceName, PolicyType, CoverageDetails

#### (১৮) Unit — পরিমাপ একক
- **কন্ট্রোলার:** UnitController (GeneralConfig ব্যবহার)
- **পারমিশন:** CustomAuthorize
- **উদাহরণ:** kg, cm, mmol/L

#### (১৯) LabTestType — ল্যাব টেস্ট ক্যাটাগরি
- **কন্ট্রোলার:** LabTestTypeController (GeneralConfig)
- **উদাহরণ:** Blood Test, Urine Test, Stool Test

---

### ২.২ Bed-সম্পর্কিত মাস্টার ডেটা (গুরুত্বপূর্ণ!)

#### BedType — বেডের ধরন
- **কন্ট্রোলার:** BedTypeController
- **পারমিশন:** `Permissions.Settings.BedTypeConfiguration`
- **এনটিটি:** আলাদা টেবিল (GeneralConfig নয়)
- **ফর্ম ফিল্ড:** BedTypeName, Code, Description, IsCriticalCare (চেকবক্স), Capacity, CostPerDay
- **উদাহরণ:** ICU, General Ward, Private Room, Semi-Private, HDU

#### BedStatus — বেড স্ট্যাটাস (ড্রপডাউন মান)
- **কন্ট্রোলার:** BedStatusController
- **পারমিশন:** `Permissions.Settings.BedStatusConfiguration`
- **স্টোরেজ:** GeneralConfig টেবিল, ConfigKey="BedStatus", Enum=২৮
- **ফর্ম ফিল্ড:** ConfigKey (auto="BedStatus"), ConfigValue
- **উদাহরণ ভ্যালু:** Available, Occupied, Under Maintenance, Closed, Reserved
- **কেন এখানে রাখা?** — এটি ড্রপডাউন মাস্টার তালিকা; PAMS/FACILITY-এ আসল স্ট্যাটাস ফিল্ড আছে

#### BedGender — বেড জেন্ডার বিধি
- **কন্ট্রোলার:** BedGenderController
- **পারমিশন:** `Permissions.Settings.BedGenderConfiguration`
- **স্টোরেজ:** GeneralConfig, ConfigKey="BedGender", Enum=২৯
- **উদাহরণ ভ্যালু:** Male, Female, Unisex

---

### ২.৩ ইনফেকশন মাস্টার (হায়ারার্কিক্যাল)

| লেভেল | কন্ট্রোলার | পারমিশন |
|--------|------------|---------|
| InfectionCategory (root) | InfectionCategoryController | `Permissions.Settings.InfectionCategoryConfiguration` |
| ParentInfectionCategory | ParentInfectionCategoryController | `Permissions.Settings.ParentInfectionCategoryConfiguration` |
| ChildInfectionCategory | ChildInfectionCategoryController | `Permissions.Settings.ChildInfectionCategoryConfiguration` |
| InfectionType | InfectionTypeController | CustomAuthorize |
| InfectionCategoryType (junction) | InfectionCategoryTypeController | `Permissions.Settings.InfectionCategoryTypeConfiguration` |

---

### ২.৪ অপারেশনাল ক্লিনিকাল ফিচার

#### Consultation — কনসালটেশন ওয়ার্কস্পেস
- **কন্ট্রোলার:** ConsultationController
- **অ্যাকশন:** Index, DoctorConsultation, Generate (টোকেন), Print
- **পারমিশন:** CustomAuthorize
- **ফিচার:** ট্যাবড UI — Complaint → Examination → Diagnosis → Prescription → Advice → Follow-up; টোকেন কিউ ম্যানেজমেন্ট

#### Prescription — প্রেসক্রিপশন
- **কন্ট্রোলার:** PrescriptionController
- **অ্যাকশন:** Index, Add, Edit, Detail, Print, LabPrint, Delete, GetVitalNameOptions, GetPrescriptionOptions, PatientPreviousHistory, PatientSectionHistory, QuickEntry, PatientChart, SearchPatient, UploadExcel, GetMedicines, GetPatient, New
- **ডিপেন্ডেন্সি:** MedicineInformation, Dosage, GenericType, Patient, Appointment, Doctor
- **ফর্ম ফিল্ড:** PatientId, DoctorId, AppointmentId, PrescriptionDate, Medicines (list), Dosage, Frequency, Instructions, LabRequests
- **বিশেষ ফিচার:**
  - Generic/Brand টগল
  - Dosage প্যাটার্ন (1-0-1, SOS, HS)
  - বাংলা ইউনিকোড সাপোর্ট
  - Excel ইম্পোর্ট
  - সিগনেচার সহ প্রিন্ট

#### PatientAdmission — রোগী ভর্তি (PCARE-এর পুরাতন)
- **কন্ট্রোলার:** PatientAdmissionController
- **অ্যাকশন:** Index, Add, Edit, Delete, ActiveInactive, Discharge, Transfer, Cancel, IsWardNoExists
- **পারমিশন:** `Permissions.Settings.PatientAdmissionConfiguration`
- **ডিপেন্ডেন্সি:** BedType, BedStatus, BedGender
- **ফর্ম ফিল্ড:** PatientId, BedTypeId, **WardNo (string)**, **BedNo (string)**, AdmissionDate, DischargeDate, DischargeReason, Status, BedFee
- **মনে রাখবেন:** এটি legacy ডিজাইন (WardNo/BedNo স্ট্রিং); PAMS-এ আধুনিক FK-ভিত্তিক `BedAllocation` রয়েছে

#### PatientChart — পেশেন্ট চার্ট
- **PatientChartController** — `Permissions.Settings.PatientChartConfiguration` — চার্ট টেমপ্লেট
- **PatientChartDisplayOrderController** — CustomAuthorize — ডাক্তার-নির্দিষ্ট সেকশন অর্ডার (GetMy, SaveMy, SaveForMany — এডমিন বাল্ক)

#### PatientFluidBalance — ফ্লুইড ইনটেক/আউটপুট
- **কন্ট্রোলার:** PatientFluidBalanceController
- **অ্যাকশন:** Index, Add, Edit, Details, EnumIntakeOptions, EnumOutputOptions
- **ফর্ম ফিল্ড:** PatientId, DoctorId, IntakeRoute, OutputRoute, Quantity, Time

#### PatientExercise, PatientModality, PatientHealthInsurance
- প্রতিটি রোগীর সাথে ব্যায়াম/মোডালিটি/বীমা ম্যাপিং কন্ট্রোলার
- ফর্ম ফিল্ড: PatientId + relevant master IDs + dates

#### LabResult — ল্যাব ফলাফল
- **কন্ট্রোলার:** LabResultController
- **ফর্ম ফিল্ড:** PatientId, LabTestTypeId, Result, DateOfTested, TechnicianName, Status

#### DicomImage — DICOM ইমেজ
- **কন্ট্রোলার:** DicomImageController
- **লাইব্রেরি:** FellowOakDicom
- **অ্যাকশন:** TakeDicomImage (GET), Index (POST file upload)

#### ProcedureRecording, DeviceRecording
- সার্জারি/ডিভাইস ইমপ্লান্টের রেকর্ড
- পারমিশন: `Permissions.Settings.ProcedureRecordingConfiguration`, `Permissions.Settings.DeviceRecordingConfiguration`

#### TumorBoard — টিউমার বোর্ড মিটিং
- **কন্ট্রোলার:** TumorBoardController
- **পারমিশন:** `Permissions.Settings.TumorBoardConfiguration`
- **ফর্ম ফিল্ড:** TumorBoardDate, PatientId, CasePresentation, Attendees, RecommendedTreatment

#### BirthNotification — জন্ম নিবন্ধন
- **কন্ট্রোলার:** BirthNotificationController
- নবজাতকের MRN অটো-জেনারেট

#### MRDRequestType — মেডিকেল রেকর্ড রিকোয়েস্ট
- **কন্ট্রোলার:** MRDRequestTypeController
- **উদাহরণ:** Patient Copy, Insurance, Research

---

### ২.৫ PCARE ওয়ার্কফ্লো (ডাক্তারের জার্নি)

```
১. Consultation → অ্যাপয়েন্টমেন্ট তালিকা → ডাক্তার "Start" ক্লিক
   ↓
২. Vital ক্যাপচার (নার্স) → BP, Pulse, Temp, SpO2
   ↓
৩. Consultation ওয়ার্কস্পেস → Complaint
   ↓
৪. Examination → Diagnosis (Disease মাস্টার থেকে)
   ↓
৫. Investigation অর্ডার → LabResult-এ যায়
   ↓
৬. Prescription → MedicineInformation থেকে → Dosage → প্রিন্ট
   ↓
৭. ভর্তি প্রয়োজন হলে → PAMS-এ পাঠানো হয়
```

---

## ৩. EMERG মডিউল

**পূর্ণরূপ:** Emergency Department
**উদ্দেশ্য:** ED-তে রোগীর আগমন থেকে ডিসপোজিশন পর্যন্ত
**মোট কন্ট্রোলার:** ১৭ | **পারমিশন:** সব CustomAuthorize

### ৩.১ মাস্টার ডেটা সেটআপ (অগ্রাধিকার ক্রমে)

#### (১) TriageCategory — ESI ক্যাটাগরি
- **কন্ট্রোলার:** TriageCategoryController
- **অ্যাকশন:** Index, Add, Edit, Delete, Details, IsNameExists
- **ফর্ম ফিল্ড:** Name, Code, Description, DisplayOrder, Color, SLA
- **প্রয়োজনীয় ভ্যালু:** ESI 1 (Resuscitation), ESI 2 (Emergent), ESI 3 (Urgent), ESI 4 (Less Urgent), ESI 5 (Non-Urgent)

#### (২) Bay — ED বে (BayAssignmentController-এ ম্যানেজ)
- **অ্যাকশন:** AddBay, EditBay, DeleteBay, IsCodeExists, MarkReady, SetOutOfService, RestoreBay
- **ফর্ম ফিল্ড:** Code, ZoneType (Resus/Acute/Fast Track/Observation/Pediatric), Status (Vacant/Occupied/OutOfService), SortOrder, Notes
- **উদাহরণ Bay কোড:** RESUS-1, RESUS-2, MED-1, MED-2, FT-1, OBS-1

#### (৩) Ambulance — অ্যাম্বুলেন্স ফ্লিট
- **কন্ট্রোলার:** AmbulanceController
- **অ্যাকশন:** AddAmbulance, EditAmbulance, DeleteAmbulance, IsCodeExists
- **ফর্ম ফিল্ড:** Code, RegistrationNumber, Type (Basic/Advanced), DriverName, DriverPhone, DriverAge, Crew, Status (AtBase/OnCall/Transporting), Latitude, Longitude

#### (৪) Vital Signs (PCARE থেকে রিইউজ)
- ED ট্রায়াজে BP, HR, RR, SpO2, Temp, GCS, Glucose, Pain Score — সব PCARE Vital মাস্টার থেকে আসে

### ৩.২ অপারেশনাল ফিচার

#### PatientArrival — রোগীর আগমন
- **কন্ট্রোলার:** PatientArrivalController
- **অ্যাকশন:** Index, RegisterArrival, GetPatientById, SearchPatientByMobile, GetArrivalById, EditArrival, DeleteArrival, UpdateStatus
- **ডিপেন্ডেন্সি:** Patient (ACARE), DoctorRegistration, Bay, TriageCategory
- **ফর্ম ফিল্ড:**
  - PatientId (পুরাতন রোগী হলে) বা নতুন এন্ট্রি: FirstName, LastName, Mobile, Gender, Age/DOB
  - DoctorId
  - ArrivalMode (Ambulance/Walk-in/Referral)
  - ChiefComplaint
  - EsiLevel (প্রাথমিক)
  - BayCode (ঐচ্ছিক প্রি-অ্যাসাইন)
  - IsMlc (পুলিশ কেস), IsResus (রিসাসিটেশন)

#### TriageAssessment — ট্রায়াজ
- **কন্ট্রোলার:** TriageAssessmentController
- **অ্যাকশন:** Index, AddTriage, GetById, Delete, UpdateStatus
- **ডিপেন্ডেন্সি:** TriageCategory, VitalSign, EmergencyArrival
- **ফর্ম ফিল্ড:** ArrivalId, EsiLevel (1-5), TriageCategoryId, PainScore (0-10), ChiefComplaint, TriagedByName, VitalSignIds[], VitalValues[]
- **রাউটিং লজিক:**
  - ESI-1 → সরাসরি BayAssignment (Resus) + Code Blue অটো-অ্যাক্টিভ
  - ESI-2 বা (ESI-3 + অস্বাভাবিক ভাইটাল) → BayAssignment
  - ESI-3/4/5 → WaitingRoom

#### BayAssignment — বে অ্যাসাইনমেন্ট
- **কন্ট্রোলার:** BayAssignmentController
- **অ্যাকশন:** Index, AssignBay, EditAssignment, DeleteAssignment, VacateBay, GetAssignmentById
- **ফর্ম ফিল্ড:** BayId, EmergencyArrivalId, PatientId, PatientName, Mrn, Age, Gender, Complaint, EsiLevel, Doctor, AssignedBy, AssignedAt

#### WaitingRoom — অপেক্ষমাণ কক্ষ
- **কন্ট্রোলার:** WaitingRoomController
- **অ্যাকশন:** Index, CallNext, Call
- **ফর্ম ফিল্ড:** sentTo (গন্তব্য বে কোড)

#### CodeBlue — কোড ব্লু/ট্রমা
- **কন্ট্রোলার:** CodeBlueController
- **অ্যাকশন:** Index, Activate, AddEvent, Close
- **ফর্ম ফিল্ড:** ArrivalId, CodeType (CodeBlue/CodeRed/Trauma), EventType, Detail, Outcome (Stabilised/Expired)

#### Reassessment — পুনঃমূল্যায়ন
- **কন্ট্রোলার:** ReassessmentController
- **অ্যাকশন:** Index, Reassess
- **ফর্ম ফিল্ড:** ArrivalId, OriginalTriageId, NewEsi, TriggerReason (Routine/Deterioration/Improvement), Notes

#### EdOrders — ED অর্ডার
- **কন্ট্রোলার:** EdOrdersController
- **অ্যাকশন:** Index, AddOrder, Delete, ProceedToDisposition
- **ফর্ম ফিল্ড:** ArrivalId, PatientId, DoctorId, BayId, OrderType (Lab/Imaging/Procedure/Med/IV/O2/Consult), OrderSet (Sepsis/Chest Pain/Stroke), OrderDetail, Status (Ordered/Collected/InProcess/Completed)

#### EdDisposition — ED ডিসপোজিশন
- **কন্ট্রোলার:** EdDispositionController
- **অ্যাকশন:** Index, RecordDecision
- **ফর্ম ফিল্ড:** ArrivalId, Decision (Discharge/AdmitWard/AdmitICU/Transfer/OR/LAMA/Expired/Observe), DoctorId, Specialty, PreliminaryDiagnosis, HandoffNotes, LamaReason, RiskAcknowledged
- **হ্যান্ডঅফ লজিক:**
  - AdmitWard/AdmitICU → EmergencyAdmit তৈরি → PAMS/EmergencyAdmissions-এ রিডাইরেক্ট
  - Discharge → ACARE/Invoice
  - Transfer/OR → ED রেকর্ড ক্লোজ

#### EmergencyAdmit — ED→IPD ব্রিজ
- **কন্ট্রোলার:** EmergencyAdmitController
- **অ্যাকশন:** Index, OpenInPams
- শুধু পেন্ডিং ED ভর্তি দেখায় যা PAMS গ্রহণের অপেক্ষায়

#### EmergencyPatient — সক্রিয় ED রোগী
- **কন্ট্রোলার:** EmergencyPatientController
- **অ্যাকশন:** Index, Add, Details, Edit
- সমন্বিত ED রোগী ভিউ — arrival + triage + bay + orders

#### Ambulance Dispatch
- **AmbulanceController-এর কল-সম্পর্কিত অ্যাকশন:** AddDispatch, EditDispatch, DeleteCall, MarkOnScene, MarkTransporting, MarkEdArrived, MarkAtBase, UpdateLocation (API Key auth), ActiveMapData, NotifyEd, PeekNextCallNumber
- **ফর্ম ফিল্ড:** CallNumber (auto), CallTime, Caller, Location, Latitude, Longitude, Complaint, PatientId, ResponseTimeMinutes, OnSceneTime, EdArrivedTime, EtaMinutes, Outcome, EdNotified

#### MassCasualty (MCI), EmergencyCensus, EmergencyDashboard, EmergencyReports
- **MassCasualtyController** — দুর্যোগ মোড সক্রিয়করণ, ১০-ধাপ চেকলিস্ট
- **EmergencyCensusController** — রিয়েল-টাইম বে ম্যাপ (TV ডিসপ্লে)
- **EmergencyDashboardController** — KPI: arrivals, waiting, in-bay, critical, admits, discharged
- **EmergencyReportsController** — ১২ রিপোর্ট: Door-to-Doc, ESI Mix, LWBS, Code Blue Log, Sepsis Bundle, STEMI D2B, 72-hr Return

### ৩.৩ EMERG সম্পূর্ণ ওয়ার্কফ্লো

```
১. PatientArrival → আগমন রেকর্ড (Walk-in/Ambulance/Referral)
   ↓
২. TriageAssessment → ESI লেভেল + ভাইটাল
   ↓
   ├─ ESI-1 → BayAssignment (Resus) → CodeBlue auto
   ├─ ESI-2 বা ESI-3 (অস্বাভাবিক) → BayAssignment
   └─ ESI-3/4/5 → WaitingRoom → Call → BayAssignment
   ↓
৩. Active Care: EdOrders (Lab/Imaging/Meds/Procedures)
   ↓
৪. Reassessment (যদি অবস্থার পরিবর্তন হয়)
   ↓
৫. EdDisposition → সিদ্ধান্ত:
   ├─ Discharge → Invoice
   ├─ AdmitWard/ICU → EmergencyAdmit → PAMS EmergencyAdmissions
   ├─ Transfer → external
   ├─ OR → অপারেশন থিয়েটার
   ├─ LAMA → consent + risk
   └─ Expired → death certificate
```

---

## ৪. PAMS মডিউল

**পূর্ণরূপ:** Patient Admission Management System
**উদ্দেশ্য:** ভর্তির অনুরোধ থেকে সক্রিয় ভর্তি
**মোট কন্ট্রোলার:** ২৫ | **পারমিশন:** সব CustomAuthorize

### ৪.১ মাস্টার ডেটা সেটআপ

#### (১) AdmissionType — ভর্তির ধরন
- **কন্ট্রোলার:** AdmissionTypeController
- **অ্যাকশন:** Index, Add, Edit, Details
- **ফর্ম ফিল্ড:** AdmissionTypeName, Code
- **উদাহরণ:** Elective, Emergency, Day-care, Transfer, Newborn, Maternity, Surgery

#### (২) BedDefinition — PAMS বেড মাস্টার
- **কন্ট্রোলার:** BedDefinitionController
- **অ্যাকশন:** Index, Add, Edit, Details
- **ফর্ম ফিল্ড:**
  - BedNumber
  - Department
  - BedGender (Common/Male/Female)
  - BedStatus (Vacant/Occupied/UnderMaintenance)
  - BedClass (General/Private/SemiPrivate)
  - ServiceCenter
  - BedType (Regular/ICU/Isolation)
  - BedCategory
  - Unit
  - DailyCharge
  - RoomUnitId (FACILITY RoomUnit-এর সাথে ঐচ্ছিক FK)

#### (৩) ReferralHospital — রেফারেল হাসপাতাল
- **কন্ট্রোলার:** ReferralHospitalController
- **ফর্ম ফিল্ড:** Hospital name, address, phone, contact person

#### (৪) NursingCarePlan — নার্সিং কেয়ার প্ল্যান টেমপ্লেট
- **কন্ট্রোলার:** NursingCarePlanController
- **এম্বেডেড টেমপ্লেট:** PatientProblem, NursingInstruction, ExpectedOutcome, NursingIntervention
- **উদাহরণ:** Respiratory Care Plan, Cardiac Care Plan, Post-Surgery Care

#### (৫) Drug — ওষুধ ক্যাটালগ (PAMS-নির্দিষ্ট স্লাইস)
- **কন্ট্রোলার:** DrugController
- **ফর্ম ফিল্ড:** DrugName, Price, IssueStatus, AuthorizedBy

#### (৬) AdmissionChecklistItem টেমপ্লেট (অটো-সিড)
- ভর্তির গেট চেকলিস্ট আইটেম স্বয়ংক্রিয়ভাবে সিডেড হয়
- উদাহরণ: Identity verified, Insurance cleared, Allergies documented, BedAssigned

### ৪.২ অপারেশনাল ফিচার

#### PatientAdmissionRequest — ভর্তির অনুরোধ (ইনবক্স)
- **কন্ট্রোলার:** PatientAdmissionRequestController
- **অ্যাকশন:** Index, AdmissionList, Add, Details, Edit, Accept, Reject
- **ডিপেন্ডেন্সি:** DoctorRegistration, Specialization, AdmissionType, BedDefinition, ReferralHospital
- **ফর্ম ফিল্ড:**
  - PatientId (Picker বা RegisterPatient থেকে)
  - DoctorId
  - AdmissionTypeId
  - DepartmentId
  - Source (Elective/OPD/Direct/Booking)
  - BedType
  - StayLengthValue, StayLengthType (Days/Weeks)
  - AdmissionCategory
  - ReasonForRequest
  - DietPreference
  - Priority (High/Medium/Low)
  - ProbableDiagnosis
  - AdvanceAmount
  - AmountCollectionType
  - Mobile, Email
  - Remarks

#### PlannedAdmissions — পরিকল্পিত ভর্তি ড্যাশবোর্ড
- **কন্ট্রোলার:** PlannedAdmissionsController
- **অ্যাকশন:** Index, Accept, Reject
- **KPI:** TodayCount, TomorrowCount, ThisWeekCount, PendingApprovalCount

#### EmergencyAdmissions — জরুরি ভর্তি (EMERG থেকে)
- **কন্ট্রোলার:** EmergencyAdmissionsController
- **অ্যাকশন:** Index, Accept
- **ফর্ম ফিল্ড:** EmergencyAdmitId, RoomUnitId (বেড অ্যালোকেশন)
- **KPI:** TodayEdAdmits, TotalAdmitsToday, DirectAdmissions, CriticalIcuCount
- **পাইপলাইন:** ED Accept → PatientAdmission তৈরি → AdmissionChecklist

#### WaitingList — অপেক্ষমান তালিকা
- **কন্ট্রোলার:** WaitingListController
- **অ্যাকশন:** Index
- বেড টাইপ অনুযায়ী কিউ; বেড খালি হলে অটো-প্রমোট

#### PreAdmissionWorkup — প্রি-অ্যাডমিশন ওয়ার্কআপ
- **কন্ট্রোলার:** PreAdmissionWorkupController
- **অ্যাকশন:** Index, Order, Complete, Clear, Delete
- **ফর্ম ফিল্ড:** AdmissionId, InvestigationType (Lab/Imaging/ECG/Ultrasound), OrderedByDoctorId, Notes, Status (Pending/InProgress/Completed), ResultSummary, IsCleared

#### RiskPredictor — ঝুঁকি মূল্যায়ন
- **কন্ট্রোলার:** RiskPredictorController
- **অ্যাকশন:** Index
- Fall risk, VTE, Pressure Injury স্কোরিং

#### FinancialClearance — আর্থিক ছাড়
- **কন্ট্রোলার:** FinancialClearanceController
- **অ্যাকশন:** Index, Capture
- **ফর্ম ফিল্ড:** AdmissionId, Amount, Mode (Cash/Card/Insurance/Cheque/bKash), InsuranceAmount, Status (Pending/Cleared/Failed/Refunded), DepositAmount, CapturedAt
- **KPI:** PendingTodayCount, ClearedTodayCount, TotalDepositToday, FailedCount

#### PatientCostEstimation — খরচের আনুমানিক হিসাব
- **কন্ট্রোলার:** PatientCostEstimationController
- **অ্যাকশন:** Index, Add, Details
- **সাব-চার্জ:** PatientBedCharge, PatientProcedureCharge, PatientDrugCharge, PatientPharmacyCharge, PatientServiceCharge

#### RegisterPatient — ভর্তির দিন রেজিস্ট্রেশন
- **কন্ট্রোলার:** RegisterPatientController
- **অ্যাকশন:** Index, Add, Edit, Details
- **ফর্ম ফিল্ড:** FirstName, LastName, DOB, Gender, Mobile, Email, Address, PatientID (MRN), InsuranceProvider, PolicyNumber
- **ব্যবহার:** রিস্টব্যান্ড প্রিন্ট (৩ কপি)

#### AdmissionChecklist — ভর্তির গেট চেকলিস্ট
- **কন্ট্রোলার:** AdmissionChecklistController
- **অ্যাকশন:** Index, MarkCleared, AssignBed
- **ফর্ম ফিল্ড:** AdmissionId, ItemKey (গেট টাস্ক), RoomUnitId, BedDefinitionId
- **গেট আইটেম:** Identity, Insurance, Allergies, BedAssigned, Documentation, ConsentSigned ইত্যাদি

#### PatientOrientation — রোগী ওরিয়েন্টেশন
- **কন্ট্রোলার:** PatientOrientationController
- **অ্যাকশন:** Index, MarkComplete
- **১১-টপিক চেকলিস্ট:** ওয়ার্ড লেআউট, খাবার সময়, রাউন্ড সিডিউল, ওষুধ, রোগীর অধিকার, ভিজিটর নীতি ইত্যাদি; WhatsApp হ্যান্ডআউট

#### ActiveAdmission — সক্রিয় ভর্তি ড্যাশবোর্ড
- **কন্ট্রোলার:** ActiveAdmissionController
- **অ্যাকশন:** Index
- **ডিপেন্ডেন্সি:** PatientAdmission, BedAllocation, FinancialClearance, ConsultationRequest, PatientVital
- **দেখায়:** Bed location, Vitals, Consultations, Lab orders, Financial clearance, LOS

#### AdmissionVitals — ভর্তির ভাইটাল
- **কন্ট্রোলার:** AdmissionVitalsController
- **অ্যাকশন:** Index, Add, Edit, Delete
- **ফর্ম ফিল্ড:** AdmissionId, VitalSign type, Value, Unit, RecordedAt, RecordedBy

#### Consultations — কনসালটেশন অনুরোধ
- **কন্ট্রোলার:** ConsultationsController
- **অ্যাকশন:** Index, Request, Respond, Close, Delete
- **ফর্ম ফিল্ড:** AdmissionId, SpecialistDoctorId, RequestType (Medical/Surgical/Anesthesia), Indication, Status

#### CurrentInpatients — বর্তমান ভর্তি
- **কন্ট্রোলার:** CurrentInpatientsController
- লাইভ সেন্সাস — ওয়ার্ড/ডিপার্টমেন্ট/LOS/ডায়াগনোসিস

#### Sterilization — স্টেরিলাইজেশন
- **কন্ট্রোলার:** SterilizationController
- প্রসূতি রোগীদের জন্য

#### PamsCancellations — ক্যান্সেলেশন/ডিসচার্জ
- **কন্ট্রোলার:** PamsCancellationsController
- **অ্যাকশন:** Index, Cancel, Discharge
- **ফর্ম ফিল্ড:** AdmissionId, Reason, DischargeDate, FinalDiagnosis, Disposition

#### PamsDashboard ও PamsReports
- ৬ KPI: admissions today, pending, waiting list, beds available, deposits, cancellations
- ১০ রিপোর্ট: Daily Admissions, ED-to-Floor TAT, Deposit Collection, Cancellation Analysis

### ৪.৩ PAMS সম্পূর্ণ ওয়ার্কফ্লো

**পরিকল্পিত ভর্তি (Planned Path):**
```
১. PatientAdmissionRequest → অনুরোধ (পেন্ডিং)
   ↓
২. PlannedAdmissions → Accept/Reject (বুকিং অফিসার)
   ↓
৩. PreAdmissionWorkup → ল্যাব/ইমেজিং অর্ডার → Clear
   ↓
৪. FinancialClearance → ডিপোজিট গ্রহণ
   ↓
৫. RiskPredictor → ঝুঁকি স্কোর
   ↓
৬. WaitingList → বেড খালি না হলে কিউ
   ↓
৭. RegisterPatient → আইডেন্টিটি যাচাই + রিস্টব্যান্ড
   ↓
৮. AdmissionChecklist → বেড অ্যাসাইন + গেট টাস্ক
   ↓
৯. PatientOrientation → ১১-টপিক বুঝিয়ে দেওয়া
   ↓
১০. ActiveAdmission → সক্রিয় ভর্তি (PCARE-এ ক্লিনিকাল হ্যান্ডঅফ)
   ↓
১১. PamsCancellations/Discharge → শেষ
```

**জরুরি ভর্তি (Emergency Path):**
```
EMERG EdDisposition → AdmitWard/ICU
   ↓
PAMS EmergencyAdmissions → Accept
   ↓
PatientAdmission auto-create
   ↓
AdmissionChecklist → PatientOrientation → ActiveAdmission
```

---

## ৫. WBM মডিউল

**পূর্ণরূপ:** Ward & Bed Management
**উদ্দেশ্য:** শারীরিক অবকাঠামো (Ward → Room → RoomUnit) সেটআপ ও পরিচালনা
**অবস্থান:** [HMS.Web/Areas/WBM/](../HMS.Web/Areas/WBM/)

### ৫.১ MasterDataController — কেন্দ্রীয় লুকআপ ম্যানেজমেন্ট

ট্যাবড UI: WardType / RoomType / RoomUnitType — তিনটি একই পেজে।

#### WardType অ্যাকশন
- `CreateWardType(code, name)` — POST
- `UpdateWardType(id, name)` — POST
- `DeleteWardType(id)` — POST (IsSystem চেক)

**সিডেড ভ্যালু (Migration 20260421061345):**
MALE, FEMALE, ICU, CABIN, PEDIATRIC, MATERNITY, GENERAL

#### RoomType অ্যাকশন
- `CreateRoomType(code, name, allowsPatientStay)` — POST
- **সিডেড ভ্যালু:**
  - PATIENT_ROOM — allowsPatientStay=true
  - DOCTOR_CHAMBER, NURSE_STATION, TEST_ROOM, PROCEDURE_ROOM, OT, RECEPTION, IMAGING — allowsPatientStay=false

#### RoomUnitType অ্যাকশন
- `CreateRoomUnitType(code, name, isExclusive)` — POST
- **সিডেড ভ্যালু:**
  - BED — isExclusive=true
  - DESK — isExclusive=true
  - CHAIR — isExclusive=false
  - SLOT — isExclusive=false
  - MACHINE_SLOT — isExclusive=true

### ৫.২ WardManagementController — ওয়ার্ড CRUD

- **অ্যাকশন:** Index, Create, Delete
- **ফর্ম ফিল্ড:**
  - Code (required, unique) — যেমন "GEN-M-12"
  - Name (required) — যেমন "General Male Ward"
  - NameLocal (ঐচ্ছিক) — বাংলা অনুবাদ
  - WardTypeId (FK)
  - FloorNo, Building, Description
- **বিজনেস রুল:** সক্রিয় রুম থাকলে ওয়ার্ড ডিলিট করা যাবে না

### ৫.৩ RoomsController — রুম CRUD

- **অ্যাকশন:** Index(wardId), Create, Delete
- **ফর্ম ফিল্ড:** WardId, RoomTypeId, RoomNumber (unique per ward), DisplayName, Capacity, Notes
- **বিজনেস রুল:** AllowsPatientStay=false রুমে BED যোগ করা যাবে না

### ৫.৪ RoomUnitsController — বেড/ইউনিট CRUD

- **অ্যাকশন:** Index(roomId), Create, Delete
- **ফর্ম ফিল্ড:**
  - RoomId, RoomUnitTypeId
  - UnitLabel (unique per room) — যেমন "BED-01", "A1"
  - Status (enum: Available, Occupied, Reserved, UnderMaintenance, Decommissioned)
  - Notes

### ৫.৫ BedAllocationController, BedMapController

বর্তমানে প্লেসহোল্ডার — Index() মাত্র।

### ৫.৬ WbmDataSeederService — ServiceLocationMap

ফাইল: [HMS.Web/Areas/WBM/Services/WbmDataSeederService.cs](../HMS.Web/Areas/WBM/Services/WbmDataSeederService.cs)

প্যাটার্ন-ভিত্তিক ম্যাপিং:
- Checkup/Consultation → CONSULT/201
- Cardiology → CONSULT/202
- X-Ray/Ultrasound/USG/MRI/CT → IMG/101
- CBC/Blood Count/Urine/Stool → PATH/102
- ECG/Echo/EEG → PATH/110

### ৫.৭ ডাটাবেস টেবিল

- facility_wards, facility_ward_types
- facility_rooms, facility_room_types
- facility_room_units, facility_room_unit_types
- facility_room_links
- facility_service_location_maps

সব টেবিলে অডিট ফিল্ড: Id (Guid), Created, LastModified, IsActive, IsDeleted (soft-delete)।

---

## ৬. ডুপ্লিকেট ফিচার বিশ্লেষণ

### প্রশ্ন: BedStatus কি PCARE-এ ব্যবহার হয়? কেন এখানে রাখা হয়েছে? অন্য মডিউলেও কি একই জিনিস আছে?

### সংক্ষিপ্ত উত্তর

**BedStatus PCARE-এ একটি "ড্রপডাউন মাস্টার তালিকা" হিসেবে আছে** — এটি প্রকৃত বেডের স্ট্যাটাস না, বরং স্ট্যাটাসের *সম্ভাব্য মানগুলোর* তালিকা যা অন্য মডিউলগুলো ড্রপডাউন হিসেবে ব্যবহার করে।

### ৩-স্তরের কাঠামো

| স্তর | মডিউল | স্টোরেজ | উদ্দেশ্য | উদাহরণ |
|------|--------|---------|----------|---------|
| **কনফিগারেশন স্তর** | **PCARE** | `GeneralConfig` (ConfigKey="BedStatus", Enum=28) | ড্রপডাউন মাস্টার তালিকা | "Available", "Occupied", "UnderMaintenance" |
| **শারীরিক স্তর** | **FACILITY** | `RoomUnit.Status` (enum) | প্রকৃত বেডের রিয়েল-টাইম স্ট্যাটাস | RoomUnitStatus.Available, Occupied... |
| **অপারেশনাল স্তর** | **PAMS** | `BedDefinition.BedStatus` (string) | নির্দিষ্ট ভর্তির সময় বেডের অবস্থা | "Occupied" (string) |
| **ED স্তর** | **EMERG** | `Bay.Status` | ED বে স্ট্যাটাস | Vacant/Occupied/OutOfService |

### কেন PCARE-এ রাখা হয়েছে?

১. **ঐতিহাসিক কারণ:** PCARE হলো ক্লিনিকাল মাস্টার ডেটার কেন্দ্রবিন্দু — BedType, BedStatus, BedGender একই জায়গায় কনফিগার করা সহজ।

২. **পুরাতন PatientAdmission ডিজাইন:** PCARE-এর `PatientAdmission` এনটিটিতে `WardNo` ও `BedNo` স্ট্রিং হিসেবে রাখা — তখন এই ড্রপডাউন মান দরকার ছিল।

৩. **GeneralConfig ব্যবস্থা:** ছোট ছোট ড্রপডাউন একসাথে এক টেবিলে রাখার জন্য GeneralConfig তৈরি — BedStatus একটি কী।

৪. **এডমিন কনভিনিয়েন্স:** এডমিনদের জন্য বেডের তিনটি কনফিগ (BedType, BedStatus, BedGender) একই পেজ-গ্রুপে।

### এটা কি ডুপ্লিকেট?

**সম্পূর্ণ ডুপ্লিকেট না — এটা একটি কনফিগ vs অপারেশনাল ডেটা বিভাজন:**

```
PCARE BedStatus (GeneralConfig)
  └─ ড্রপডাউন মান সরবরাহ করে ↓
     ├─ FACILITY RoomUnit.Status (enum) — প্রকৃত বেডের অবস্থা
     ├─ PAMS BedDefinition.BedStatus (string) — ভর্তির সময় অবস্থা
     └─ EMERG Bay.Status — ED বে অবস্থা
```

### প্রকৃত ওভারল্যাপ যেগুলো লক্ষণীয়

| ওভারল্যাপ | মডিউল ১ | মডিউল ২ | মন্তব্য |
|------------|---------|---------|---------|
| **BedType (entity) vs RoomUnitType** | PCARE | FACILITY | দুটোই বেডের শ্রেণীবিভাগ — সত্যিকার ওভারল্যাপ |
| **PatientAdmission.WardNo/BedNo (string) vs BedAllocation (FK)** | PCARE | PAMS | PCARE legacy ডিজাইন; PAMS আধুনিক FK-ভিত্তিক |
| **BedDefinition vs RoomUnit** | PAMS | FACILITY | PAMS-এ ভর্তি-নির্দিষ্ট অ্যাট্রিবিউট (gender, daily charge) যোগ; FK-এ সংযুক্ত |
| **Bay vs RoomUnit** | EMERG | FACILITY | EMERG-এর Bay স্বতন্ত্র ED ওয়ার্কফ্লোর জন্য — যুক্তিসঙ্গত আলাদা |

### সুপারিশ (ভবিষ্যৎ রিফ্যাক্টর)

১. **PCARE `BedType` ও FACILITY `RoomUnitType` একীভূত করা** — দুটোই বেডের ধরন।
২. **PCARE `PatientAdmission.WardNo/BedNo` স্ট্রিং ফিল্ড অবসর করা** — PAMS `BedAllocation` (FK-ভিত্তিক) ব্যবহার করুন।
৩. **BedStatus মাস্টার তালিকা PCARE-এ থাকতে পারে**, কিন্তু এর মান FACILITY-এর `RoomUnitStatus` enum-এর সাথে সিঙ্ক্রোনাইজ করতে হবে।

---

## ৭. মাস্টার ডেটা সেটআপের ক্রম

নতুন হাসপাতাল সেটআপের সময় এই ক্রম অনুসরণ করুন:

### ধাপ ১ — RBAC সেটআপ
1. ApplicationRole তৈরি (Admin, Doctor, Nurse, Receptionist, Pharmacist, Ward Manager, ED Nurse, Admission Officer)
2. RbacPermission রোলে অ্যাসাইন
3. Users তৈরি ও রোল অ্যাসাইন

### ধাপ ২ — শারীরিক অবকাঠামো (FACILITY/WBM)
1. **WardType** সেটআপ (auto-seeded: MALE, FEMALE, ICU...)
2. **RoomType** সেটআপ (auto-seeded: PATIENT_ROOM, DOCTOR_CHAMBER...)
3. **RoomUnitType** সেটআপ (auto-seeded: BED, DESK, CHAIR...)
4. **Ward** তৈরি (WardManagementController)
5. **Room** তৈরি (RoomsController)
6. **RoomUnit (Bed)** তৈরি (RoomUnitsController)

### ধাপ ৩ — ACARE মাস্টার (২০+ আইটেম)
ক্রম:
1. Prefix → 2. IdentityType → 3. AddressType → 4. PatientType
5. RegisterType → 6. PreRegType → 7. RegRelationship → 8. RegTypeCompany
9. ConsentType → 10. MediaName
11. Institution → 12. Specialization
13. PaymentType → 14. PaymentMethod → 15. CardType → 16. BeneficiaryBank
17. DiscountType → 18. Discount
19. MedicalServiceCategory → 20. ServiceGroup → 21. AppointmentType
22. TimeSlot → 23. ScheduleSlot
24. **DoctorRegistration → Chamber → DoctorSchedule**

### ধাপ ৪ — PCARE মাস্টার
1. Complaint → 2. Disease → 3. Investigation → 4. Procedure
5. Dosage → 6. Unit
7. GenericType → 8. MedicineManufacturer → 9. MedicineInformation → 10. GenericTypeMedicine
11. Vital → 12. Allergy → 13. Immunization
14. Equipment → 15. Modality
16. DiagnosisDepartment → 17. DiagnosisTest → 18. LabTestType
19. **BedType → BedStatus → BedGender** (বেড কনফিগ)
20. HealthInsurance
21. InfectionCategory → ParentInfectionCategory → ChildInfectionCategory → InfectionType
22. MedicalService → MRDRequestType

### ধাপ ৫ — EMERG মাস্টার
1. TriageCategory (ESI 1-5)
2. Bay (Resus, Acute, Fast Track, Observation zones)
3. Ambulance fleet
4. VitalSign (PCARE থেকে রিইউজ)

### ধাপ ৬ — PAMS মাস্টার
1. AdmissionType
2. BedDefinition (RoomUnit-এর সাথে FK সংযুক্ত)
3. ReferralHospital
4. NursingCarePlan টেমপ্লেট
5. AdmissionChecklistItem (অটো-সিড)
6. Drug ক্যাটালগ

### ধাপ ৭ — অপারেশনাল ব্যবহার শুরু
এখন রিসেপশনিস্ট, ডাক্তার, নার্স, এডমিশন অফিসার সবাই কাজ শুরু করতে পারবেন।

---

## পরিশিষ্ট: মডিউল-ক্রস ইন্টিগ্রেশন

```
ACARE Registration → MRN জেনারেট
   ↓
ACARE Appointment → Invoice
   ↓
PCARE Consultation → Prescription
   ↓
যদি ভর্তি প্রয়োজন:
   ├─ PAMS PatientAdmissionRequest (Elective)
   └─ EMERG (Emergency) → EdDisposition → PAMS EmergencyAdmissions
   ↓
PAMS Pre-Workup → Financial → Checklist → Orientation
   ↓
PAMS ActiveAdmission ↔ WBM Bed (RoomUnit) ↔ PCARE Clinical Data
   ↓
PAMS Discharge → Invoice (ACARE) → Records (PCARE)
```

---

## শেষ কথা

এই ম্যানুয়াল HMS-এর সম্পূর্ণ কোডবেস ও বিদ্যমান ডকুমেন্টেশন বিশ্লেষণ করে তৈরি। নির্দিষ্ট কোনো ফিচারের আরও বিস্তারিত প্রয়োজন হলে নিচের ফাইলগুলো দেখুন:

- [docs/modules/ACARE.md](modules/ACARE.md)
- [docs/modules/PCARE.md](modules/PCARE.md)
- [docs/modules/EMERG.md](modules/EMERG.md), [docs/modules/EMERG/](modules/EMERG/)
- [docs/modules/PAMS.md](modules/PAMS.md), [docs/modules/PAMS/](modules/PAMS/)
- [docs/CREATE_FEATURE_GUIDE.md](CREATE_FEATURE_GUIDE.md)
- [CLAUDE.md](../CLAUDE.md)

**আপডেট:** ২০২৬-০৫-১২ | **লেখক:** Auto-generated from HMS codebase analysis
