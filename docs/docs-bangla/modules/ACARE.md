# ACARE — Ambulatory Care

**মডিউল কোড:** `ACARE`
**এরিয়া ফোল্ডার:** [HMS.Web/Areas/ACARE/](../../HMS.Web/Areas/ACARE/)
**সাইডবার গ্রুপ:** *Ambulatory Care* · icon `fa fa-user-plus` · order `3`
**স্ট্যাটাস:** 🟢 ~৯৫% সম্পূর্ণ

---

## 1. সংক্ষিপ্ত বিবরণ

ACARE হলো হাসপাতালের **সদর দরজা (front door)**। রোগী আসার মুহূর্ত থেকে আউটপেশেন্ট ভিজিট শেষে চলে যাওয়া পর্যন্ত প্রতিটি ইন্টারঅ্যাকশন এর অধীন, এবং ডাক্তার-সরবরাহের দিকটাও এর হাতে: কে এখানে কাজ করেন, কখন available, কোন chamber-এ, এবং কত ফি নেন। ডাউনস্ট্রিম মডিউলগুলো ([PCARE](PCARE.md), [LIS](LIS.md), [PHAR](PHAR.md), [PAMS](PAMS.md)) তাদের রেকর্ড একটি ACARE **Visit** + **Appointment**-এর সাথে যুক্ত করে।

প্রধান ব্যবহারকারী: **Receptionist**, **Front Desk**, **Billing Assistant**, **Doctor** (নিজের শিডিউলের জন্য)।

---

## 2. মেনু ও সাবমেনু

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

### URL রেফারেন্স

| Route | Page | কী কাজে লাগে |
|-------|------|---------------|
| `/ACARE/AcareDashboard` | Dashboard | KPI টাইল — আজকের অ্যাপয়েন্টমেন্ট, রেজিস্ট্রেশন, রেভিনিউ, slot utilization। |
| `/ACARE/PreRegistration` | Pre-Registration list | 3-ফিল্ড কুইক ইনটেক সহ ওয়াক-ইন কিউ (name, mobile, complaint)। |
| `/ACARE/Registration` | Registration list | MRN / mobile / NID / name দিয়ে সার্চসহ পূর্ণ রোগী রেজিস্ট্রি। |
| `/ACARE/Registration/Add` | Registration — New | 6-গ্রুপ ফর্ম: Demographics, Address, Emergency Contact, Identity, Bio, Survey। |
| `/ACARE/Registration/Edit/{id}` | Registration — Edit | বিদ্যমান রোগীর demographics / identity / address আপডেট করা। |
| `/ACARE/Registration/SearchPatients?term=` | Patient Search API | MRN/mobile autocomplete-এর জন্য LIS, PHAR, PAMS-এ পুনঃব্যবহৃত AJAX endpoint। |
| `/ACARE/PatientType` | Patient Type | মাস্টার তালিকা: General / Corporate / Insurance / VIP / Free ইত্যাদি। |
| `/ACARE/DoctorRegistration` | Doctor Registration | HRM employee-কে একটি ডাক্তার প্রোফাইলের সাথে লিংক — specialty, BMDC no, fees, photo/signature। |
| `/ACARE/DoctorSchedule` | Doctor Schedule | ডাক্তার/chamber/day-of-week প্রতি সাপ্তাহিক পুনরাবৃত্ত schedule নিয়ম। |
| `/ACARE/ScheduleSlot` | Schedule Slot | schedule + slot duration থেকে তৈরি প্রি-জেনারেটেড slot গ্রিড। |
| `/ACARE/Chamber` | Chamber | যেসব ফিজিক্যাল রুমে ডাক্তার রোগী দেখেন; multi-branch সাপোর্টেড। |
| `/ACARE/Specilization` | Specialization | specialty ও sub-specialty-র মাস্টার তালিকা (Cardiology, Pediatrics, …)। |
| `/ACARE/DoctorAppointment` | Appointment list | কলাম: Time, Date, Patient, Mobile, Dept, Unit, Doctor, Status, Payment, Action। |
| `/ACARE/DoctorAppointment/Add` | Appointment — Book | ক্যাসকেড Specialty → Doctor → Service → Date → Slot; invoice line তৈরি করে। |
| `/ACARE/AppointmentType` | Appointment Type | New / Follow-up / Emergency / Video / Health Check। |
| `/ACARE/TimeSlot` | Time Slot | schedule-এ ব্যবহৃত নামযুক্ত টাইম ব্যান্ড (যেমন Morning, Afternoon)। |
| `/ACARE/Invoice` | Invoice list | Status, Category, Date, MRN, Mobile, Sponsor দিয়ে ফিল্টার। |
| `/ACARE/Invoice/Add` | Invoice — New | MRN দিন → line-item (Consult + Service + Drug) → discount → payment। |
| `/ACARE/BillingAssistant` | Billing Assistant | কাউন্টারে দ্রুত multi-service বিলিংয়ের হেল্পার স্ক্রিন। |
| `/ACARE/PaymentMethod` | Payment Method | Cash / Card / Mobile / Bank transfer / Insurance split। |
| `/ACARE/PaymentType` | Payment Type | Advance / Full / Partial / Waiver। |
| `/ACARE/CardType` | Card Type | Visa / Mastercard / Amex / স্থানীয় debit নেটওয়ার্ক। |
| `/ACARE/BeneficiaryBank` | Beneficiary Bank | হাসপাতাল যেসব ব্যাংক অ্যাকাউন্টে টাকা গ্রহণ করতে পারে। |
| `/ACARE/Discount` | Discount | প্রয়োগ করা discount এন্ট্রি (reason + approver সহ)। |
| `/ACARE/DiscountType` | Discount Type | Staff / Corporate / Promo / Manual — percentage বনাম flat। |
| `/ACARE/Institution` | Institution | হাসপাতালের branch / campus। |
| `/ACARE/MedicalServiceCategory` | Medical Service Category | Consultation / Procedure / Diagnostic / Package গ্রুপিং। |
| `/ACARE/RegisterType` | Register Type | General, B2B, Corporate, Website, Portal, Insurance, Free। |
| `/ACARE/RegTypeCompany` | Reg Type Company | যেসব করপোরেট কোম্পানি তাদের staff-কে sponsor করে (B2B)। |
| `/ACARE/PreRegType` | Pre-Registration Type | Walk-in / Phone-in / Website lead শ্রেণিবিন্যাস। |
| `/ACARE/RegRelationship` | Reg. Relationship | dependent-দের জন্য Father / Mother / Spouse / Guardian। |
| `/ACARE/IdentityType` | Identity Type | NID / Passport / Birth Certificate / Driving License। |
| `/ACARE/AddressType` | Address Type | Present / Permanent / Office / Emergency। |
| `/ACARE/ConsentType` | Consent Type | Treatment / Surgery / Data-sharing consent টেমপ্লেট। |
| `/ACARE/MediaName` | Media Name | রেফারেল সোর্স attribution (newspaper, FB, Google, friend)। |
| `/ACARE/Prefix` | Prefix | নামের prefix (Mr / Mrs / Dr / Hon.)। |
| `/ACARE/Seed` | UAT Seed | টেস্টিংয়ের জন্য ডেমো doctor, service, schedule, patient সিড করা। |

---

## 3. পারমিশন

ACARE পেজ নিয়ন্ত্রণকারী permission slug ([Permissions.cs](../../HMS.Common/Values/Permissions.cs) + `rbac_permissions` DB টেবিল থেকে)।

| Slug | স্কোপ |
|------|-------|
| `acare` | মডিউল রুট — যেকোনো ACARE পেজ |
| `acare.pre-registration` | Pre-Registration list / add / edit |
| `acare.registration` | পূর্ণ Registration CRUD |
| `acare.appointment` | Doctor Appointment CRUD |
| `acare.doctor-registration` | Doctor Registration |
| `acare.schedule` | Doctor Schedule + Slots |
| `acare.opd-billing` | Invoice ও পেমেন্ট গ্রহণ |
| `acare.billing-assistant` | Billing Assistant হেল্পার পেজ |

অন্তর্নিহিত C# constant (একাংশ):

| C# constant | যে Slug তৈরি করে |
|-------------|---------------|
| `Permissions.PreRegistration.ListView` | `Permissions.PR.LV` |
| `Permissions.Registration.AddEdit` | `Permissions.Reg.C` |
| `Permissions.DoctorRegistration.Delete` | `Permissions.DReg.D` |
| `Permissions.DoctorAppointment.AddEdit` | `Permissions.DA.C` |
| `Permissions.Invoice.AddEdit` | `Permissions.I.C` |

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | সম্পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | user/role এনটিটিতে delete নেই |
| Receptionist | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — registration + appointment |
| EmergencyStaff | ✅ | ✅ | ✅ | ⛔ | Walk-in / emergency registration পথ |
| Doctor | ✅ | ⛔ | 🟡 | ⛔ | শুধু নিজের schedule; appointment তালিকা দেখতে পারেন |
| Billing (role) | ✅ | ✅ | ✅ | ⛔ | Invoice + payment |

Receptionist হলো ক্যানোনিকাল প্রধান রোল — গ্রান্ট `acare`, `registration`, `dashboard.access`-এর সাথে প্যাটার্ন-ম্যাচ করা ([SeedData_Summary.md](../SeedData_Summary.md#c-role--permission-mapping) দেখুন)।

---

## 5. মূল ফিচার

- ওয়াক-ইনের জন্য **3-ফিল্ড Pre-Registration** (name, mobile, complaint) — স্বয়ংক্রিয়ভাবে queue token তৈরি করে।
- **Full Registration** — demographics, address, emergency contact, identity, bio, survey জুড়ে 6-গ্রুপ ফর্ম।
- সাপ্তাহিক পুনরাবৃত্ত নিয়ম, holiday/exception, এবং দিন-প্রতি quota সহ **Doctor + Schedule + Slot** মডেল।
- double-booking ঠেকাতে confirm-এ AJAX re-check সহ **Slot grid** availability API।
- **Appointment lifecycle:** Pending → Confirmed → Settled / Cancelled / No-show / Rescheduled।
- multi-service line, discount type, একাধিক payment method সহ **Unique ID (MRN) দিয়ে Invoice**।
- registration, booking, ও reminder-এ **SMS + Email** নোটিফিকেশন (ALERT মডিউল দিয়ে)।
- ডাক্তার দিয়ে ফিল্টারযোগ্য **FullCalendar 5** রঙ-কোডেড ক্যালেন্ডার ভিউ।

---

## 6. ইউজার জার্নি (সম্পূর্ণ ওয়ার্কফ্লো)

### Journey A — ওয়াক-ইন OPD ভিজিট (নতুন রোগী)

**সংশ্লিষ্ট ব্যক্তি:** Receptionist → Doctor → Cashier · **ট্রিগার:** রোগী ফ্রন্ট ডেস্কে আসেন · **ফলাফল:** পরিশোধিত invoice, prescription ইস্যু, ভিজিট settled।

1. **Receptionist** `/ACARE/PreRegistration` খোলেন → **Name, Mobile, Complaint** দেন → **Save** একটি queue token প্রিন্ট করে।
2. pre-reg সারিতে **Convert to Full Registration** অ্যাকশন ক্লিক করেন → ফিল্ড প্রি-ফিল করা অবস্থায় `/ACARE/Registration/Add` খোলে।
3. **6টি গ্রুপ** পূরণ করেন: Demographics, Address, Emergency Contact, Identity (NID স্ক্যান আপলোড), Bio, Survey → **Save** → MRN তৈরি হয় এবং **QR সহ patient card** স্বয়ংক্রিয়ভাবে প্রিন্ট হয়।
4. Receptionist রোগীর প্রোফাইলে **Book Appointment** ক্লিক করেন → `/ACARE/DoctorAppointment/Add`। Specialty → Doctor → Medical Service → Date → গ্রিডে খোলা slot বাছেন → **Confirm** (AJAX re-check race condition ঠেকায়)।
5. সিস্টেম `/ACARE/Invoice`-এ স্বয়ংক্রিয়ভাবে একটি **Invoice** line তৈরি করে → Cashier `/ACARE/Discount` দিয়ে discount (যদি থাকে) প্রয়োগ করেন → Payment Method বাছেন → cash/card নেন → **Settle**। রসিদ প্রিন্ট হয়।
6. রোগী chamber-এ যান; **Doctor** `/ACARE/DoctorAppointment` থেকে সারি খোলেন, **Start Consultation** ক্লিক করেন → [PCARE Consultation](PCARE.md)-এ যান → Rx + investigation লেখেন।
7. অ্যাপয়েন্টমেন্ট তালিকায় ফিরে, সারির স্ট্যাটাস **Pending → Confirmed → Settled** যায়। ডাক্তারের দেওয়া lab order [LIS](LIS.md)-এ, prescription [PHAR](PHAR.md)-এ যায়।

### Journey B — ফিরতি রোগীর ফলো-আপ (নির্দিষ্ট সময়সীমার মধ্যে ফ্রি)

**সংশ্লিষ্ট ব্যক্তি:** Receptionist → Doctor · **ট্রিগার:** রোগী ডাক্তারের "free follow-up" উইন্ডোর মধ্যে ভিজিট করেন · **ফলাফল:** ফলো-আপ ভিজিট বিনা চার্জে রেকর্ড।

1. Receptionist `/ACARE/Registration` খোলেন, **MRN বা mobile** দিয়ে সার্চ করেন, রোগীতে ক্লিক করেন।
2. রোগীর প্রোফাইলে → **New Appointment** → **Appointment Type = Follow-up** বাছেন।
3. সিস্টেম ডাক্তারের প্রোফাইলে (`/ACARE/DoctorRegistration`) ডাক্তারের **follow-up free-within N days** নিয়ম যাচাই করে।
4. উইন্ডোর ভেতরে হলে invoice স্বয়ংক্রিয়ভাবে Consult line **₹0 / Waived** চিহ্নিত করে। উইন্ডোর বাইরে হলে পূর্ণ ফি প্রযোজ্য।
5. ডাক্তার [PCARE](PCARE.md)-এ যথারীতি consult করেন; কোনো cash নেওয়া হয় না।

### Journey C — অগ্রিম নির্ধারিত অ্যাপয়েন্টমেন্ট (পেমেন্টসহ)

**সংশ্লিষ্ট ব্যক্তি:** Receptionist (কাউন্টার) অথবা Patient (portal, ভবিষ্যতে) · **ট্রিগার:** রোগী ভবিষ্যৎ তারিখ চান · **ফলাফল:** slot ধরে রাখা + advance পরিশোধ।

1. `/ACARE/DoctorAppointment/Add` → ক্যালেন্ডার থেকে ভবিষ্যৎ তারিখ বাছেন → slot গ্রিড দেখায় **সাদা=খালি, ধূসর=নেওয়া (hover-এ রোগীর নাম)**।
2. slot সিলেক্ট করেন → **Appointment Type = Scheduled** → **Payment = Advance**।
3. Cashier `/ACARE/Invoice/Add` দিয়ে advance নেন → রসিদ প্রিন্ট → অ্যাপয়েন্টমেন্ট স্ট্যাটাস = **Confirmed**।
4. ALERT মডিউল দিয়ে SMS + Email যায় (টেমপ্লেটেড)।
5. ভিজিটের দিন Receptionist `/ACARE/DoctorAppointment`-এ সারি খুঁজে **Arrived** মার্ক করেন → ডাক্তার consult করেন।

### Journey D — Cancel / Reschedule / No-Show

**সংশ্লিষ্ট ব্যক্তি:** Receptionist · **ট্রিগার:** রোগী বা ডাক্তার আসতে পারছেন না · **ফলাফল:** slot খালি, refund হ্যান্ডল করা।

1. Receptionist `/ACARE/DoctorAppointment`-এ সারি খুঁজে → **Action menu**।
2. **Reschedule** → নতুন slot বাছেন → মূল slot খালি হয়, audit trail রাখা হয়।
3. **Cancel** → বাধ্যতামূলক **reason picker** (Patient request / Doctor unavailable / Duplicate / Other) → পরিশোধিত হলে [ACC](ACC.md)-এ refund workflow ট্রিগার করে।
4. **No-show** → terminal state, সারি বন্ধ হয়, কোনো refund নেই।
5. **Bulk Reschedule** (ডাক্তার অসুস্থ) → ওই তারিখের ডাক্তারের সব সারি সিলেক্ট করে → পরের available তারিখে সরান।

### Journey E — Doctor ও Schedule সেটআপ (admin, ডাক্তারপ্রতি একবার)

**সংশ্লিষ্ট ব্যক্তি:** Admin / HR · **ট্রিগার:** নতুন ডাক্তার অনবোর্ডিং · **ফলাফল:** ডাক্তার bookable হন।

1. HR [HRM](HRM.md)-এ employee তৈরি করে।
2. Admin `/ACARE/DoctorRegistration/Add` খোলেন → HRM employee লিংক করেন → specialty, BMDC no, **Consultation / Follow-up / Emergency fees**, free-within-N-days নিয়ম, photo, signature যোগ করেন।
3. `/ACARE/Chamber` খোলেন → ডাক্তারের chamber(s) assign করেন।
4. `/ACARE/DoctorSchedule/Add` খোলেন → সাপ্তাহিক নিয়ম যোগ করেন: Day-of-week, start/end time, chamber, valid-from/valid-to, appointment type প্রতি quota।
5. `/ACARE/ScheduleSlot` পরের N সপ্তাহের জন্য slot গ্রিড স্বয়ংক্রিয়ভাবে তৈরি করে।
6. ডাক্তার এখন appointment booking ক্যাসকেডে দেখা যান।

### Journey F — করপোরেট (B2B) রোগী রেজিস্ট্রেশন

**সংশ্লিষ্ট ব্যক্তি:** Receptionist · **ট্রিগার:** চুক্তিবদ্ধ কোম্পানির কর্মী ভিজিট করেন · **ফলাফল:** ভিজিট কোম্পানিকে বিল করা হয়, রোগীকে নয়।

1. Receptionist `/ACARE/Registration/Add`-এ **Registration Category = Corporate** বাছেন।
2. `/ACARE/RegTypeCompany` ড্রপডাউন থেকে কোম্পানি সিলেক্ট করেন → Patient Type ড্রপডাউন করপোরেট-eligible type-এ সংকুচিত হয়।
3. Invoice line কোম্পানির সাথে ট্যাগ হয় → `/ACARE/Invoice`-এ **Sponsor** কলাম দৃশ্যমান।
4. রোগী কাউন্টারে শুধু co-pay (যদি কনফিগার করা থাকে) দেন; বাকিটা batch-এ কোম্পানিকে invoice করা হয়।

---

## 7. সম্পর্কিত মডিউল

- [PCARE](PCARE.md) — Consultation, prescription, চার্ট ACARE অ্যাপয়েন্টমেন্টের সাথে যুক্ত হয়।
- [LIS](LIS.md) — ACARE invoice line থেকে lab order তৈরি হয়।
- [PHAR](PHAR.md) — ফার্মেসি dispensing PCARE থেকে Rx পড়ে যা ACARE ভিজিটের সাথে লিংক করা।
- [PAMS](PAMS.md) — Admission একজন আউটপেশেন্টকে ইনপেশেন্টে রূপান্তর করে।
- [EMERG](EMERG.md) — জরুরি রেজিস্ট্রেশন একটি short-form ভ্যারিয়েন্ট ব্যবহার করে।
- [RBAC](RBAC.md) — সব permission enforcement।

---

## 8. রেফারেন্স ডকুমেন্ট

- ফিচার তালিকা: [HMS.Web/docs/all/ACARE_Feature_List.md](../../HMS.Web/docs/all/ACARE_Feature_List.md)
- টাস্ক তালিকা: [HMS.Web/docs/all/ACARE_Task_List.md](../../HMS.Web/docs/all/ACARE_Task_List.md)
- প্রোটোটাইপ: [HMS.Web/docs/all/ACARE_Prototype.html](../../HMS.Web/docs/all/ACARE_Prototype.html)
- মেনু ইনডেক্স: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#acare--ambulatory-care)
