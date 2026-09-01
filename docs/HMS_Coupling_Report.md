# HMS প্রজেক্ট — Module Coupling বিশ্লেষণ রিপোর্ট

**তৈরির তারিখ:** 2026-09-01  
**স্কোপ:** `entity/`, `repo/`, `service/`, `view/` — এই ৪টি লেয়ারের Areas ফোল্ডার  
**পদ্ধতি:** প্রতিটি `.cs` ফাইলে `Areas.<ModuleName>` প্যাটার্ন খুঁজে বের করা হয়েছে যেখানে সেই মডিউল ফাইলটির নিজের মডিউল নয় — অর্থাৎ এক মডিউলের কোড অন্য মডিউলের namespace/class ব্যবহার করছে কিনা।

> ⚠️ **সতর্কতা**: এই রিপোর্টটি static text-pattern স্ক্যানের ফলাফল, পূর্ণাঙ্গ static-analysis টুল নয়। কিছু reference ইচ্ছাকৃত ও গ্রহণযোগ্য হতে পারে (যেমন সত্যিকারের Shared Kernel/master data)। প্রতিটি আইটেম manually যাচাই করে নিন refactor করার আগে।

---

## ১. নির্বাহী সারাংশ

| Layer | Coupling চিহ্নিত লাইন সংখ্যা | প্রভাবিত Area সংখ্যা | ঝুঁকির মাত্রা |
|---|---|---|---|
| Repository Layer (Data Access) | 102 | 15 | 🔴 সর্বোচ্চ ঝুঁকি |
| Service Layer (Business Logic) | 243 | 20 | 🟠 উচ্চ ঝুঁকি |
| View Layer (Controllers/Views) | 666 | 23 | 🟡 মাঝারি ঝুঁকি |

**মূল পর্যবেক্ষণ:**
- **Repo Layer** এ coupling সবচেয়ে বিপজ্জনক, কারণ এখানে coupling মানেই সরাসরি ডাটাবেস/entity-গ্রাফ জোড়া লাগা — refactor সবচেয়ে ব্যয়বহুল।
- **View Layer** এ coupling সংখ্যায় বেশি হলেও তুলনামূলক কম বিপজ্জনক (Controller/ViewModel স্তরে একাধিক মডিউলের ডেটা compose করা অনেক সময় স্বাভাবিক)।
- `ACARE`, `ACC`, `SVC`, `PCARE` — এই ৪টি মডিউল একে অপরের Repository layer এ **সরাসরি এবং দ্বিমুখীভাবে (circular)** নির্ভরশীল — এটি রিপোর্টের সবচেয়ে গুরুত্বপূর্ণ finding, নিচে বিস্তারিত।

---

## ২. 🔴 সংকটপূর্ণ: Circular Dependency Cluster (Repo Layer)

নিচের ৪টি মডিউল একে অপরের Repository কে সরাসরি reference করছে, এবং সম্পর্কটি **চক্রাকার** — অর্থাৎ এই ৪টির যেকোনো একটিকে আলাদা করতে গেলে বাকি ৩টি সাথে চলে আসবে।

```
ACARE ──► ACC, PCARE, SVC
ACC   ──► ACARE, PCARE, SVC
PCARE ──► ACARE, SVC
SVC   ──► ACARE, PCARE
```

### `ACARE` (repo layer) → cluster এর বাকি সদস্যদের reference

| ফাইল | লাইন | কোড | টার্গেট মডিউল |
|---|---|---|---|
| `repo/Areas/ACARE/RegistrationRepository.cs` | 2 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/ACARE/InvoiceRepository.cs` | 4 | `using HMS.Entities.Areas.ACC;` | ACC |
| `repo/Areas/ACARE/InvoiceRepository.cs` | 7 | `using HMS.Repository.Areas.SVC.Contracts;` | SVC |

### `ACC` (repo layer) → cluster এর বাকি সদস্যদের reference

| ফাইল | লাইন | কোড | টার্গেট মডিউল |
|---|---|---|---|
| `repo/Areas/ACC/JournalEntryRepository.cs` | 5 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/ACC/JournalEntryRepository.cs` | 6 | `using HMS.Entities.Areas.SVC;` | SVC |
| `repo/Areas/ACC/Contracts/IJournalEntryRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` | ACARE |
| `repo/Areas/ACC/Contracts/IJournalEntryRepository.cs` | 5 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/ACC/Contracts/IJournalEntryRepository.cs` | 6 | `using HMS.Entities.Areas.SVC;` | SVC |

### `SVC` (repo layer) → cluster এর বাকি সদস্যদের reference

| ফাইল | লাইন | কোড | টার্গেট মডিউল |
|---|---|---|---|
| `repo/Areas/SVC/ServiceGroupRepository.cs` | 2 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/ServiceGroupRepository.cs` | 6 | `using HMS.Repository.Areas.PCARE.Contracts;` | PCARE |
| `repo/Areas/SVC/MedicalServiceCategoryRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/MedicalServiceUnitOfWork.cs` | 2 | `using HMS.Repository.Areas.PCARE.Contracts;` | PCARE |
| `repo/Areas/SVC/DrugCatalogRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/MedicalServiceRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` | ACARE |
| `repo/Areas/SVC/MedicalServiceRepository.cs` | 3 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/MedicalServiceRepository.cs` | 7 | `using HMS.Repository.Areas.PCARE.Contracts;` | PCARE |
| `repo/Areas/SVC/ServiceGroupUnitOfWork.cs` | 3 | `using HMS.Repository.Areas.PCARE.Contracts;` | PCARE |
| `repo/Areas/SVC/Contracts/IDrugCatalogRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/Contracts/IMedicalServiceRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` | ACARE |
| `repo/Areas/SVC/Contracts/IMedicalServiceRepository.cs` | 3 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/Contracts/IServiceGroupRepository.cs` | 2 | `using HMS.Entities.Areas.PCARE;` | PCARE |
| `repo/Areas/SVC/Contracts/IMedicalServiceCategoryRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` | PCARE |

### `PCARE` (repo layer) → cluster এর বাকি সদস্যদের reference

| ফাইল | লাইন | কোড | টার্গেট মডিউল |
|---|---|---|---|
| `repo/Areas/PCARE/CustomerRepository.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` | ACARE |
| `repo/Areas/PCARE/PrescriptionRepository.cs` | 2 | `using HMS.Entities.Areas.SVC.NotMapped;` | SVC |
| `repo/Areas/PCARE/Contracts/IGenericTypeMedicineRepository.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` | ACARE |
| `repo/Areas/PCARE/Contracts/IInfectionUnitOfWork.cs` | 1 | `﻿using HMS.Repository.Areas.ACARE.Contracts;` | ACARE |
| `repo/Areas/PCARE/Contracts/IPrescriptionRepository.cs` | 2 | `using HMS.Entities.Areas.SVC.NotMapped;` | SVC |
| `repo/Areas/PCARE/Contracts/ICustomerRepository.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` | ACARE |
| `repo/Areas/PCARE/Contracts/ICustomerUnitOfWork.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` | ACARE |

---

## ৩. Fan-in বিশ্লেষণ ("God Module" শনাক্তকরণ)

কতগুলো ভিন্ন Area একটি নির্দিষ্ট মডিউলের উপর নির্ভরশীল — সংখ্যা বেশি হলে সেই মডিউল একটি অলিখিত "Shared Kernel" হয়ে উঠেছে (ইচ্ছাকৃত হলে ঠিক আছে, নাহলে ঝুঁকিপূর্ণ)।

### Repository Layer (Data Access)

| মডিউল | কতগুলো ভিন্ন Area এর উপর নির্ভরতা তৈরি করেছে |
|---|---|
| `ACARE` | 7 |
| `SVC` | 4 |
| `FACILITY` | 4 |
| `PCARE` | 3 |
| `ACC` | 3 |
| `PHAR` | 1 |
| `SCM` | 1 |
| `Repository` | 1 |

### Service Layer (Business Logic)

| মডিউল | কতগুলো ভিন্ন Area এর উপর নির্ভরতা তৈরি করেছে |
|---|---|
| `ACARE` | 15 |
| `SVC` | 9 |
| `PCARE` | 9 |
| `FACILITY` | 8 |
| `SCM` | 5 |
| `LIS` | 5 |
| `ACC` | 4 |
| `WBM` | 3 |

### View Layer (Controllers/Views)

| মডিউল | কতগুলো ভিন্ন Area এর উপর নির্ভরতা তৈরি করেছে |
|---|---|
| `ACARE` | 22 |
| `SVC` | 14 |
| `PCARE` | 11 |
| `LIS` | 10 |
| `FACILITY` | 9 |
| `ACC` | 8 |
| `WBM` | 6 |
| `HRM` | 6 |

---

## ৪. বিস্তারিত ফাইল ও লাইন লিস্ট (সম্পূর্ণ তালিকা)

প্রতিটি Area, তার মধ্যে কোন কোন টার্গেট মডিউলের সাথে কোথায় কোথায় coupling আছে — refactor এর জন্য এই লিস্ট সরাসরি ব্যবহার করুন।

### Repository Layer (Data Access)

#### `ACARE`

**→ `ACC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/ACARE/InvoiceRepository.cs` | 4 | `using HMS.Entities.Areas.ACC;` |

**→ `PCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/ACARE/RegistrationRepository.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |

**→ `SVC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/ACARE/InvoiceRepository.cs` | 7 | `using HMS.Repository.Areas.SVC.Contracts;` |

#### `ACC`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/ACC/Contracts/IJournalEntryRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `PCARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/ACC/JournalEntryRepository.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/ACC/Contracts/IJournalEntryRepository.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/ACC/JournalEntryRepository.cs` | 6 | `using HMS.Entities.Areas.SVC;` |
| `repo/Areas/ACC/Contracts/IJournalEntryRepository.cs` | 6 | `using HMS.Entities.Areas.SVC;` |

#### `EMERG`

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/EMERG/BayRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/EMERG/Contracts/IBayRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |

#### `HRM`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/HRM/HrmRepositories.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/HRM/Contracts/IHrmRepositories.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

#### `IMS`

**→ `PHAR` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/IMS/InventoryReceiptUnitOfWork.cs` | 2 | `using HMS.Repository.Areas.PHAR;` |
| `repo/Areas/IMS/InventoryReceiptUnitOfWork.cs` | 3 | `using HMS.Repository.Areas.PHAR.Contracts;` |
| `repo/Areas/IMS/Contracts/IInventoryReceiptUnitOfWork.cs` | 1 | `using HMS.Repository.Areas.PHAR.Contracts;` |

**→ `SCM` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/IMS/StockOutRepository.cs` | 2 | `using HMS.Entities.Areas.SCM;` |
| `repo/Areas/IMS/StockOutItemRepository.cs` | 1 | `﻿using HMS.Entities.Areas.SCM;` |
| `repo/Areas/IMS/Contracts/IStockOutItemRepository.cs` | 1 | `﻿using HMS.Entities.Areas.SCM;` |
| `repo/Areas/IMS/Contracts/IStockOutRepository.cs` | 2 | `using HMS.Entities.Areas.SCM;` |

#### `LIS`

**→ `ACARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/LIS/LisLabResultRepository.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/LIS/Contracts/ILisLabResultRepository.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/LIS/Contracts/ILisLabCultureResultRepository.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |

#### `OTM`

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/OTM/OtmRepositories.cs` | 86 | `public async Task<IList<HMS.Entities.Areas.FACILITY.Room>> GetTheatreRoomsAsync()` |
| `repo/Areas/OTM/Contracts/IOTRequestRepository.cs` | 23 | `Task<IList<HMS.Entities.Areas.FACILITY.Room>> GetTheatreRoomsAsync();` |

#### `PAMS`

**→ `FACILITY` এর সাথে coupling (10 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/PAMS/PamsRepositories.cs` | 168 | `public async Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAvailableRoomUnitsAsync()` |
| `repo/Areas/PAMS/PamsRepositories.cs` | 186 | `&& u.Status == HMS.Entities.Areas.FACILITY.RoomUnitStatus.Available` |
| `repo/Areas/PAMS/PamsRepositories.cs` | 234 | `TotalBeds = g.Count(u => u.Status != HMS.Entities.Areas.FACILITY.RoomUnitStatus.Decommissioned` |
| `repo/Areas/PAMS/PamsRepositories.cs` | 235 | `&& u.Status != HMS.Entities.Areas.FACILITY.RoomUnitStatus.OutOfService),` |
| `repo/Areas/PAMS/PamsRepositories.cs` | 237 | `u.Status == HMS.Entities.Areas.FACILITY.RoomUnitStatus.Available` |
| `repo/Areas/PAMS/PamsRepositories.cs` | 247 | `public async Task<HMS.Entities.Areas.FACILITY.Room> GetRoomByUnitAsync(Guid roomUnitId)` |
| `repo/Areas/PAMS/PamsRepositories.cs` | 257 | `public async Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAllBedRoomUnitsAsync()` |
| `repo/Areas/PAMS/Contracts/IPamsRepositories.cs` | 43 | `Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAvailableRoomUnitsAsync();` |
| `repo/Areas/PAMS/Contracts/IPamsRepositories.cs` | 45 | `Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAllBedRoomUnitsAsync();` |
| `repo/Areas/PAMS/Contracts/IPamsRepositories.cs` | 56 | `Task<HMS.Entities.Areas.FACILITY.Room> GetRoomByUnitAsync(Guid roomUnitId);` |

#### `PCARE`

**→ `ACARE` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/PCARE/CustomerRepository.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/PCARE/Contracts/IGenericTypeMedicineRepository.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/PCARE/Contracts/IInfectionUnitOfWork.cs` | 1 | `﻿using HMS.Repository.Areas.ACARE.Contracts;` |
| `repo/Areas/PCARE/Contracts/ICustomerRepository.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/PCARE/Contracts/ICustomerUnitOfWork.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/PCARE/PrescriptionRepository.cs` | 2 | `using HMS.Entities.Areas.SVC.NotMapped;` |
| `repo/Areas/PCARE/Contracts/IPrescriptionRepository.cs` | 2 | `using HMS.Entities.Areas.SVC.NotMapped;` |

#### `PHAR`

**→ `ACC` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/PHAR/PharmacyCustomerPaymentRepository.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `repo/Areas/PHAR/PharmacySaleUnitOfWork.cs` | 1 | `﻿using HMS.Repository.Areas.ACC;` |
| `repo/Areas/PHAR/PharmacySaleUnitOfWork.cs` | 2 | `using HMS.Repository.Areas.ACC.Contracts;` |
| `repo/Areas/PHAR/PharmacyCustomerPaymentUnitOfWork.cs` | 1 | `using HMS.Repository.Areas.ACC;` |
| `repo/Areas/PHAR/PharmacyCustomerPaymentUnitOfWork.cs` | 2 | `using HMS.Repository.Areas.ACC.Contracts;` |
| `repo/Areas/PHAR/Contracts/IPharmacySaleUnitOfWork.cs` | 6 | `using HMS.Repository.Areas.ACC.Contracts;` |
| `repo/Areas/PHAR/Contracts/IPharmacyCustomerPaymentRepository.cs` | 2 | `using HMS.Entities.Areas.ACC;` |
| `repo/Areas/PHAR/Contracts/IPharmacyCustomerPaymentUnitOfWork.cs` | 1 | `using HMS.Repository.Areas.ACC.Contracts;` |

#### `PKGC`

**→ `SVC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/PKGC/PackageCounsellingRepository.cs` | 4 | `using HMS.Entities.Areas.SVC;` |

#### `QUEUE`

**→ `ACARE` এর সাথে coupling (10 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/QUEUE/TicketRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/QUEUE/TicketRepository.cs` | 4 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `repo/Areas/QUEUE/QueueRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/QUEUE/QueueRepository.cs` | 4 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `repo/Areas/QUEUE/QueueUnitOfWork.cs` | 1 | `﻿using HMS.Repository.Areas.ACARE.Contracts;` |
| `repo/Areas/QUEUE/QueueCounterRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/QUEUE/QueueCounterRepository.cs` | 4 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `repo/Areas/QUEUE/Contracts/IQueueCounterRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/QUEUE/Contracts/ITicketRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/QUEUE/Contracts/IQueueServiceRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `ACC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/QUEUE/TicketRepository.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `repo/Areas/QUEUE/QueueRepository.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `repo/Areas/QUEUE/QueueCounterRepository.cs` | 3 | `using HMS.Entities.Areas.ACC;` |

#### `SCM`

**→ `ACARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/SCM/ProductDiscountUnitOfWork.cs` | 1 | `﻿using HMS.Repository.Areas.ACARE;` |
| `repo/Areas/SCM/ProductDiscountUnitOfWork.cs` | 2 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `repo/Areas/SCM/Contracts/IProductDiscountUnitOfWork.cs` | 1 | `﻿using HMS.Repository.Areas.ACARE.Contracts;` |

**→ `Repository` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/SCM/ItemAssetUnitOfWork.cs` | 8 | `namespace HMS.Repository.Areas.Repository` |

#### `SVC`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/SVC/MedicalServiceRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `repo/Areas/SVC/Contracts/IMedicalServiceRepository.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `PCARE` এর সাথে coupling (12 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/SVC/ServiceGroupRepository.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/ServiceGroupRepository.cs` | 6 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `repo/Areas/SVC/MedicalServiceCategoryRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/MedicalServiceUnitOfWork.cs` | 2 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `repo/Areas/SVC/DrugCatalogRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/MedicalServiceRepository.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/MedicalServiceRepository.cs` | 7 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `repo/Areas/SVC/ServiceGroupUnitOfWork.cs` | 3 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `repo/Areas/SVC/Contracts/IDrugCatalogRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/Contracts/IMedicalServiceRepository.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/Contracts/IServiceGroupRepository.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `repo/Areas/SVC/Contracts/IMedicalServiceCategoryRepository.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |

#### `WBM`

**→ `FACILITY` এর সাথে coupling (21 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `repo/Areas/WBM/WardTypeRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/RoomUnitRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/RoomRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/WardRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/RoomUnitTypeRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/ServiceLocationMapRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/ServiceLocationMapRepository.cs` | 2 | `using HMS.Entities.Areas.FACILITY.NotMapped;` |
| `repo/Areas/WBM/FloorRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/WardCensusSnapshotRepository.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/RoomTypeRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/BuildingRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IBuildingRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IFloorRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IServiceLocationMapRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IServiceLocationMapRepository.cs` | 2 | `using HMS.Entities.Areas.FACILITY.NotMapped;` |
| `repo/Areas/WBM/Contracts/IWardRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IRoomUnitTypeRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IWardTypeRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IRoomRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IRoomTypeRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `repo/Areas/WBM/Contracts/IRoomUnitRepository.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |

---

### Service Layer (Business Logic)

#### `ACARE`

**→ `ACC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACARE/PatientAdvancePaymentService.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `service/Areas/ACARE/PatientAdvancePaymentService.cs` | 6 | `using HMS.Services.Areas.ACC.Contracts;` |

**→ `FACILITY` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACARE/DoctorLocationService.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACARE/DoctorLocationService.cs` | 4 | `using HMS.Services.Areas.HRM.Contracts;` |

**→ `PCARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACARE/DoctorAppointmentService.cs` | 14 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `service/Areas/ACARE/DoctorAppointmentService.cs` | 16 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/ACARE/Contracts/IDoctorAppointmentService.cs` | 10 | `using HMS.Entities.Areas.PCARE.NotMapped;` |

**→ `SVC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACARE/DoctorAppointmentService.cs` | 3 | `using HMS.Services.Areas.SVC.Contracts;` |
| `service/Areas/ACARE/DoctorAppointmentService.cs` | 15 | `using HMS.Entities.Areas.SVC.NotMapped;` |
| `service/Areas/ACARE/DoctorAppointmentService.cs` | 17 | `using HMS.Entities.Areas.SVC;` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACARE/DoctorLocationService.cs` | 5 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `ACC`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACC/Contracts/IJournalEntryService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `PCARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACC/JournalEntryService.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/ACC/Contracts/IJournalEntryService.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |

**→ `SCM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACC/InvoiceReceiveService.cs` | 8 | `using HMS.Repository.Areas.SCM.Contracts;` |

**→ `SVC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ACC/JournalEntryService.cs` | 5 | `using HMS.Entities.Areas.SVC;` |
| `service/Areas/ACC/JournalEntryService.cs` | 10 | `using HMS.Services.Areas.SVC.Contracts;` |
| `service/Areas/ACC/Contracts/IJournalEntryService.cs` | 6 | `using HMS.Entities.Areas.SVC;` |

#### `CAFE`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/CAFE/CafeBillingService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `SCM` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/CAFE/CafeInventoryService.cs` | 4 | `using HMS.Entities.Areas.SCM;` |
| `service/Areas/CAFE/CafeInventoryService.cs` | 8 | `using HMS.Services.Areas.SCM.Contracts;` |

#### `DCARE`

**→ `ACARE` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 249 | `var advanceId = await _advancePayment.AddAsync(new HMS.Entities.Areas.ACARE.PatientAdvancePayment` |
| `service/Areas/DCARE/Contracts/IDcareServices.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |

**→ `EMERG` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 5 | `using HMS.Entities.Areas.EMERG;` |
| `service/Areas/DCARE/Contracts/IDcareServices.cs` | 5 | `using HMS.Entities.Areas.EMERG;` |

**→ `FACILITY` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareServices.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |

**→ `LIS` এর সাথে coupling (10 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 598 | `public async Task<IList<HMS.Entities.Areas.LIS.LabTest>> GetLabTestCatalogAsync()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 599 | `=> await _db.Set<HMS.Entities.Areas.LIS.LabTest>().AsNoTracking()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 620 | `var labTest = await _db.Set<HMS.Entities.Areas.LIS.LabTest>().AsNoTracking()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 626 | `if (HMS.Services.Areas.LIS.LabOrderRouting.IsImaging(labTest.LabDepartment?.Name))` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 697 | `var lisOrders = await _db.Set<HMS.Entities.Areas.LIS.LabOrder>().AsNoTracking()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 706 | `? new List<HMS.Entities.Areas.LIS.LabResult>()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 707 | `: await _db.Set<HMS.Entities.Areas.LIS.LabResult>().AsNoTracking()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 714 | `: await _db.Set<HMS.Entities.Areas.LIS.TestParameter>().AsNoTracking()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 727 | `IsImaging = HMS.Services.Areas.LIS.LabOrderRouting.IsImaging(inv.DeptName)` |
| `service/Areas/DCARE/Contracts/IDcareServices.cs` | 121 | `Task<IList<HMS.Entities.Areas.LIS.LabTest>> GetLabTestCatalogAsync();` |

**→ `PCARE` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 628 | `_db.Set<Entities.Areas.PCARE.PatientInvestigation>().Add(new Entities.Areas.PCARE.PatientInvestigation` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 643 | `_db.Set<Entities.Areas.PCARE.PatientDiagnosisTest>().Add(new Entities.Areas.PCARE.PatientDiagnosisTest` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 669 | `var invRows = await _db.Set<Entities.Areas.PCARE.PatientInvestigation>().AsNoTracking()` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 673 | `var labRows = await _db.Set<Entities.Areas.PCARE.PatientDiagnosisTest>().AsNoTracking()` |

**→ `SCM` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 6 | `using HMS.Entities.Areas.SCM;` |
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 11 | `using HMS.Services.Areas.SCM.Contracts;` |
| `service/Areas/DCARE/Contracts/IDcareServices.cs` | 6 | `using HMS.Entities.Areas.SCM;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DCARE/DcareBillingStoreServices.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `service/Areas/DCARE/Contracts/IDcareServices.cs` | 7 | `using HMS.Entities.Areas.SVC;` |

#### `DLY`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DLY/DlyBillingService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/DLY/Contracts/IDlyExtendedServices.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DLY/DlyServices.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/DLY/Contracts/IDlyServices.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |

**→ `LIS` এর সাথে coupling (7 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DLY/DlyExtendedServices.cs` | 4 | `using HMS.Entities.Areas.LIS;` |
| `service/Areas/DLY/DlyExtendedServices.cs` | 10 | `using HMS.Services.Areas.LIS.Contracts;` |
| `service/Areas/DLY/DlyServices.cs` | 4 | `using HMS.Entities.Areas.LIS;` |
| `service/Areas/DLY/DlyServices.cs` | 8 | `using HMS.Services.Areas.LIS.Contracts;` |
| `service/Areas/DLY/DlyServices.cs` | 14 | `using LisEquipment = HMS.Entities.Areas.LIS.Equipment;` |
| `service/Areas/DLY/Contracts/IDlyServices.cs` | 7 | `using LisEquipment = HMS.Entities.Areas.LIS.Equipment;` |
| `service/Areas/DLY/Contracts/IDlyExtendedServices.cs` | 4 | `using HMS.Entities.Areas.LIS;` |

**→ `SVC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/DLY/DlyExtendedServices.cs` | 5 | `using HMS.Entities.Areas.SVC;` |

#### `EMERG`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/EMERG/EmergencyStoreServices.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/EMERG/EdOrderWorkflowService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/EMERG/BayService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/EMERG/Contracts/IBayService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |

**→ `LIS` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/EMERG/EdOrderWorkflowService.cs` | 38 | `public async Task<System.Collections.Generic.IList<HMS.Entities.Areas.LIS.LabTest>> GetLabTestCatalogAsync()` |
| `service/Areas/EMERG/EdOrderWorkflowService.cs` | 39 | `=> await _db.Set<HMS.Entities.Areas.LIS.LabTest>().AsNoTracking()` |
| `service/Areas/EMERG/EdOrderWorkflowService.cs` | 79 | `var labTest = await _db.Set<HMS.Entities.Areas.LIS.LabTest>().AsNoTracking()` |
| `service/Areas/EMERG/Contracts/IEdOrderWorkflowService.cs` | 2 | `using HMS.Entities.Areas.LIS;` |

**→ `PCARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/EMERG/EdOrderWorkflowService.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/EMERG/Contracts/IEdOrderWorkflowService.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |

**→ `SVC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/EMERG/EmergencyStoreServices.cs` | 124 | `var fee = await _db.Set<HMS.Entities.Areas.SVC.MedicalService>().AsNoTracking()` |
| `service/Areas/EMERG/EdOrderWorkflowService.cs` | 5 | `using HMS.Entities.Areas.SVC;` |
| `service/Areas/EMERG/Contracts/IEdOrderWorkflowService.cs` | 4 | `using HMS.Entities.Areas.SVC;` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/EMERG/BayAssignmentService.cs` | 3 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `HCK`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/HCK/HckServices.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/HCK/HckExtendedServices.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `LIS` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/HCK/HckServices.cs` | 4 | `using HMS.Entities.Areas.LIS;` |
| `service/Areas/HCK/HckServices.cs` | 11 | `using HMS.Services.Areas.LIS.Contracts;` |
| `service/Areas/HCK/HckExtendedServices.cs` | 4 | `using HMS.Entities.Areas.LIS;` |
| `service/Areas/HCK/HckExtendedServices.cs` | 101 | `? new List<HMS.Entities.Areas.LIS.LabResult>()` |

**→ `PCARE` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/HCK/HckVaccinationServices.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/HCK/HckVaccinationServices.cs` | 7 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `service/Areas/HCK/HckServices.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/HCK/HckServices.cs` | 12 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `service/Areas/HCK/HckExtendedServices.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |

**→ `RIS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/HCK/HckServices.cs` | 6 | `using HMS.Entities.Areas.RIS;` |
| `service/Areas/HCK/HckServices.cs` | 13 | `using HMS.Services.Areas.RIS.Contracts;` |

**→ `SVC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/HCK/HckServices.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `service/Areas/HCK/HckServices.cs` | 14 | `using HMS.Services.Areas.SVC.Contracts;` |
| `service/Areas/HCK/Contracts/IHckServices.cs` | 3 | `using HMS.Entities.Areas.SVC;` |

#### `HRM`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/HRM/HrmServices.cs` | 35 | `public async Task<IList<HMS.Entities.Areas.ACARE.Doctor>> GetDoctorsAsync()` |
| `service/Areas/HRM/Contracts/IHrmServices.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

#### `IMS`

**→ `ACC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/IMS/StockOutService.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `service/Areas/IMS/StockOutService.cs` | 6 | `using HMS.Repository.Areas.ACC.Contracts;` |
| `service/Areas/IMS/StockOutService.cs` | 9 | `using HMS.Services.Areas.ACC.Contracts;` |

**→ `SCM` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/IMS/StockOutService.cs` | 4 | `using HMS.Entities.Areas.SCM;` |
| `service/Areas/IMS/StockOutService.cs` | 11 | `using HMS.Services.Areas.SCM.Contracts;` |
| `service/Areas/IMS/Contracts/IStockOutService.cs` | 2 | `using HMS.Entities.Areas.SCM;` |

#### `LIS`

**→ `ACARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/LIS/LisLabResultService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/LIS/LisLabResultService.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/LIS/Contracts/ILisLabResultService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |

#### `OTM`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/OTM/OtmBillingService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/OTM/OTRequestService.cs` | 289 | `public Task<IList<HMS.Entities.Areas.FACILITY.Room>> GetTheatreRoomsAsync()` |
| `service/Areas/OTM/Contracts/IOTRequestService.cs` | 48 | `Task<IList<HMS.Entities.Areas.FACILITY.Room>> GetTheatreRoomsAsync();` |

**→ `PAMS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/OTM/OtmBillingService.cs` | 4 | `using HMS.Entities.Areas.PAMS;` |
| `service/Areas/OTM/OTRequestService.cs` | 6 | `using HMS.Services.Areas.PAMS.Contracts;` |

#### `PAMS`

**→ `ACARE` এর সাথে coupling (10 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsItemUsageService.cs` | 4 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PAMS/PamsServices.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PAMS/PamsServices.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PAMS/PamsServices.cs` | 153 | `await _advancePayment.AddAsync(new HMS.Entities.Areas.ACARE.PatientAdvancePayment` |
| `service/Areas/PAMS/PamsServices.cs` | 242 | `await _advancePayment.AddAsync(new HMS.Entities.Areas.ACARE.PatientAdvancePayment` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 205 | `Task<HMS.Entities.Areas.ACARE.Invoice> GetAdmissionInvoiceAsync(Guid admissionId);` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 206 | `Task<IList<HMS.Entities.Areas.ACARE.Invoice>> GetAdmissionInvoicesAsync();` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 235 | `Task<IList<HMS.Entities.Areas.ACARE.BillingItem>> GetItemBillingLinesAsync(Guid admissionId);` |

**→ `FACILITY` এর সাথে coupling (9 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsItemUsageService.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/PAMS/PamsServices.cs` | 479 | `public Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAvailableRoomUnitsAsync()` |
| `service/Areas/PAMS/PamsServices.cs` | 482 | `public Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAllBedRoomUnitsAsync()` |
| `service/Areas/PAMS/PamsServices.cs` | 492 | `public async Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAvailableRoomUnitsByWardAsync(string ward)` |
| `service/Areas/PAMS/PamsServices.cs` | 495 | `return new List<HMS.Entities.Areas.FACILITY.RoomUnit>();` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 47 | `Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAvailableRoomUnitsAsync();` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 49 | `Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAllBedRoomUnitsAsync();` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 54 | `Task<IList<HMS.Entities.Areas.FACILITY.RoomUnit>> GetAvailableRoomUnitsByWardAsync(string ward);` |
| `service/Areas/PAMS/Contracts/IPamsItemUsageService.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |

**→ `IMS` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsItemUsageService.cs` | 6 | `using HMS.Entities.Areas.IMS;` |
| `service/Areas/PAMS/PamsItemUsageService.cs` | 12 | `using HMS.Services.Areas.IMS.Contracts;` |
| `service/Areas/PAMS/Contracts/IPamsItemUsageService.cs` | 3 | `using HMS.Entities.Areas.IMS;` |

**→ `LIS` এর সাথে coupling (12 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsInvoiceService.cs` | 70 | `var labTest = await _db.Set<HMS.Entities.Areas.LIS.LabTest>().AsNoTracking()` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 183 | `private async Task<HMS.Entities.Areas.LIS.LabOrder> BuildInpatientLabOrderAsync(` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 185 | `HMS.Entities.Areas.LIS.LabTest labTest,` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 199 | `return new HMS.Entities.Areas.LIS.LabOrder` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 246 | `join lt in _db.Set<HMS.Entities.Areas.LIS.LabTest>().AsNoTracking()` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 383 | `public async Task<IList<HMS.Entities.Areas.LIS.LabOrder>> GetLabOrdersByAdmissionAsync(Guid admissionId)` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 391 | `return new List<HMS.Entities.Areas.LIS.LabOrder>();` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 409 | `public async Task<IList<HMS.Entities.Areas.LIS.SpecimenInstance>> GetLabSamplesByAdmissionAsync(Guid admiss...` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 413 | `return new List<HMS.Entities.Areas.LIS.SpecimenInstance>();` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 415 | `return await _db.Set<HMS.Entities.Areas.LIS.SpecimenInstance>().AsNoTracking()` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 196 | `Task<IList<HMS.Entities.Areas.LIS.LabOrder>> GetLabOrdersByAdmissionAsync(Guid admissionId);` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 197 | `Task<IList<HMS.Entities.Areas.LIS.SpecimenInstance>> GetLabSamplesByAdmissionAsync(Guid admissionId);` |

**→ `PCARE` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsItemUsageService.cs` | 8 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/PAMS/PamsServices.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/PAMS/PamsServices.cs` | 9 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `service/Areas/PAMS/PreAdmissionWorkupService.cs` | 261 | `public async Task<IList<HMS.Entities.Areas.PCARE.PatientMedicine>> GetInpatientMedicinesAsync(Guid patientA...` |
| `service/Areas/PAMS/PreAdmissionWorkupService.cs` | 265 | `if (admission == null) return new List<HMS.Entities.Areas.PCARE.PatientMedicine>();` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/PAMS/Contracts/IPreAdmissionWorkupService.cs` | 49 | `Task<IList<HMS.Entities.Areas.PCARE.PatientMedicine>> GetInpatientMedicinesAsync(Guid patientAdmissionId);` |

**→ `SVC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsItemUsageService.cs` | 9 | `using HMS.Entities.Areas.SVC;` |
| `service/Areas/PAMS/PamsInvoiceService.cs` | 6 | `using HMS.Entities.Areas.SVC;` |
| `service/Areas/PAMS/Contracts/IPamsServices.cs` | 4 | `using HMS.Entities.Areas.SVC;` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PAMS/PamsServices.cs` | 10 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `PCARE`

**→ `ACARE` এর সাথে coupling (23 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PCARE/PatientAdmissionService.cs` | 15 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/PatientAdmissionService.cs` | 16 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/PatientChartService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/PrescriptionService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/HealthInsuranceService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/MedicineManufacturerService.cs` | 15 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/MedicineManufacturerService.cs` | 16 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/ImmunizationService.cs` | 15 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/ImmunizationService.cs` | 16 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/DiagnosisDepartmentService.cs` | 15 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/DiagnosisDepartmentService.cs` | 16 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/CustomerService.cs` | 2 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `service/Areas/PCARE/CustomerService.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/CustomerService.cs` | 5 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/DiagnosisTestService.cs` | 15 | `using HMS.Repository.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/DiagnosisTestService.cs` | 16 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PCARE/GenericTypeMedicineService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/Contracts/IPrescriptionService.cs` | 9 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/Contracts/IGenericTypeMedicineService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE.NotMapped;` |
| `service/Areas/PCARE/Contracts/IGenericTypeMedicineService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/Contracts/IProcedureRecordingService.cs` | 8 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PCARE/Contracts/ICustomerService.cs` | 1 | `﻿using HMS.Entities.Areas.ACARE.NotMapped;` |
| `service/Areas/PCARE/Contracts/ICustomerService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PCARE/PrescriptionService.cs` | 4 | `using HMS.Entities.Areas.SVC.NotMapped;` |
| `service/Areas/PCARE/Contracts/IPrescriptionService.cs` | 3 | `using HMS.Entities.Areas.SVC.NotMapped;` |

#### `PHAR`

**→ `ACC` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PHAR/PharmacySaleService.cs` | 5 | `using HMS.Entities.Areas.ACC;` |
| `service/Areas/PHAR/PharmacySaleService.cs` | 9 | `using HMS.Repository.Areas.ACC.Contracts;` |
| `service/Areas/PHAR/PharmacySaleService.cs` | 12 | `using HMS.Services.Areas.ACC;` |
| `service/Areas/PHAR/PharmacySaleService.cs` | 13 | `using HMS.Services.Areas.ACC.Contracts;` |
| `service/Areas/PHAR/PharmacyCustomerPaymentService.cs` | 5 | `using HMS.Entities.Areas.ACC;` |
| `service/Areas/PHAR/PharmacyCustomerPaymentService.cs` | 9 | `using HMS.Repository.Areas.ACC.Contracts;` |
| `service/Areas/PHAR/PharmacyCustomerPaymentService.cs` | 12 | `using HMS.Services.Areas.ACC.Contracts;` |
| `service/Areas/PHAR/Contracts/IPharmacyCustomerPaymentService.cs` | 4 | `using HMS.Entities.Areas.ACC;` |

**→ `IMS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PHAR/PharmacyReceiptDestinationHandler.cs` | 2 | `using HMS.Repository.Areas.IMS.Contracts;` |
| `service/Areas/PHAR/PharmacyReceiptDestinationHandler.cs` | 4 | `using HMS.Services.Areas.IMS.Contracts;` |

**→ `SCM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PHAR/PharmacySaleService.cs` | 15 | `using HMS.Services.Areas.SCM.Contracts;` |

#### `PP`

**→ `ACARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/PP/CurrentPatientService.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `service/Areas/PP/CurrentPatientService.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `service/Areas/PP/Contracts/ICurrentPatientService.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |

#### `QUEUE`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/QUEUE/QueueProcessService.cs` | 3 | `using HMS.Entities.Areas.ACARE.NotMapped;` |

**→ `PCARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/QUEUE/QueueProcessService.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/QUEUE/QueueProcessService.cs` | 8 | `using HMS.Repository.Areas.PCARE.Contracts;` |

#### `ROUTING`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ROUTING/RouteSlipGenerator.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `FACILITY` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ROUTING/RouteSlipGenerator.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |

**→ `PCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ROUTING/RouteSlipGenerator.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |

**→ `SVC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/ROUTING/RouteSlipGenerator.cs` | 5 | `using HMS.Entities.Areas.SVC;` |

#### `SCM`

**→ `ACC` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/SCM/GoodsReceiveService.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `service/Areas/SCM/GoodsReceiveService.cs` | 8 | `using HMS.Services.Areas.ACC.Contracts;` |
| `service/Areas/SCM/Contracts/IVendorCustomerPaymentService.cs` | 3 | `using HMS.Entities.Areas.ACC;` |
| `service/Areas/SCM/Contracts/IVendorCustomerPaymentService.cs` | 4 | `using HMS.Entities.Areas.ACC.NotMapped;` |

#### `SVC`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/SVC/MedicalServiceService.cs` | 225 | `public Task<IList<HMS.Entities.Areas.ACARE.Doctor>> GetDistinctDoctorsByCategoryAsync(Guid categoryId)` |
| `service/Areas/SVC/Contracts/IMedicalServiceService.cs` | 8 | `using HMS.Entities.Areas.ACARE;` |

**→ `PCARE` এর সাথে coupling (17 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/SVC/DrugCatalogService.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/MedicalServiceService.cs` | 16 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/MedicalServiceService.cs` | 18 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `service/Areas/SVC/MedicalServiceService.cs` | 20 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `service/Areas/SVC/MedicalServiceService.cs` | 22 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `service/Areas/SVC/ServiceGroupService.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/ServiceGroupService.cs` | 4 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `service/Areas/SVC/ServiceGroupService.cs` | 7 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `service/Areas/SVC/ServiceGroupService.cs` | 9 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `service/Areas/SVC/MedicalServiceCategoryService.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/MedicalServiceCategoryService.cs` | 3 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `service/Areas/SVC/Contracts/IMedicalServiceService.cs` | 9 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/Contracts/IMedicalServiceService.cs` | 11 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `service/Areas/SVC/Contracts/IMedicalServiceCategoryService.cs` | 6 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/Contracts/IMedicalServiceCategoryService.cs` | 8 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `service/Areas/SVC/Contracts/IServiceGroupService.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `service/Areas/SVC/Contracts/IServiceGroupService.cs` | 5 | `using HMS.Entities.Areas.PCARE.NotMapped;` |

#### `WBM`

**→ `FACILITY` এর সাথে coupling (22 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/WBM/BuildingService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/StationStaffService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/ServiceLocationMapService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/ServiceLocationMapService.cs` | 2 | `using HMS.Entities.Areas.FACILITY.NotMapped;` |
| `service/Areas/WBM/BedStatusService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/WardService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/FloorService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/RoomUnitService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/RoomService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/WardTypeService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/RoomTypeService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/RoomUnitTypeService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IServiceLocationMapService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IServiceLocationMapService.cs` | 2 | `using HMS.Entities.Areas.FACILITY.NotMapped;` |
| `service/Areas/WBM/Contracts/IWardService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IRoomService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IWardTypeService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IRoomUnitService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IRoomTypeService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IRoomUnitTypeService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IFloorService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `service/Areas/WBM/Contracts/IBuildingService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `service/Areas/WBM/StationStaffService.cs` | 2 | `using HMS.Services.Areas.HRM.Contracts;` |

---

### View Layer (Controllers/Views)

#### `ACARE`

**→ `ACC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/AppointmentTypeController.cs` | 4 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 6 | `using HMS.Entities.Areas.ACC;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 11 | `using HMS.Services.Areas.ACC.Contracts;` |

**→ `DCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/InvoiceController.cs` | 135 | `var dcare = new HMS.Web.Areas.DCARE.Models.DcareBillingPageModel();` |

**→ `EMERG` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/InvoiceController.cs` | 91 | `var emerg = new HMS.Web.Areas.EMERG.Models.EmergencyInvoicePageModel();` |

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/DoctorAppointmentController.cs` | 8 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/ACARE/Models/ChamberModel.cs` | 6 | `using HMS.Entities.Areas.FACILITY;` |

**→ `LIS` এর সাথে coupling (38 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 39 | `private HMS.Services.Areas.LIS.Contracts.ILabTestService _labTestService;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 40 | `private HMS.Services.Areas.LIS.Contracts.ILabOrderService _labOrderService;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 74 | `_labTestService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.LIS.Contracts.ILabTestService>();` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 75 | `_labOrderService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.LIS.Contracts.ILabOrderService>();` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 285 | `private BillingItem CreateBillingItemForLabTest(HMS.Entities.Areas.LIS.LabTest lab, BillingItem item, Guid ...` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 358 | `private async Task<HMS.Entities.Areas.LIS.LabTest> GetLabTestByIdAsync(Guid id)` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1128 | `var newOrders = new List<HMS.Entities.Areas.LIS.LabOrder>();` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1135 | `newOrders.Add(new HMS.Entities.Areas.LIS.LabOrder` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 41 | `private HMS.Services.Areas.LIS.Contracts.ILabTestService _labTestService;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 61 | `private HMS.Services.Areas.LIS.Contracts.ILisLabResultService _lisLabResultService;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 93 | `_labTestService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.LIS.Contracts.ILabTestService>();` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 100 | `_lisLabResultService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.LIS.Contracts.ILisLabResultServi...` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 148 | `var entity = new HMS.Entities.Areas.LIS.LabTest` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 201 | `panel = new HMS.Entities.Areas.LIS.TestPanel` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 224 | `dbContext.PanelTests.Add(new HMS.Entities.Areas.LIS.PanelTest` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 276 | `dbContext.TestParameters.Add(new HMS.Entities.Areas.LIS.TestParameter` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 367 | `dbContext.TestParameterConfigurations.Add(new HMS.Entities.Areas.LIS.TestParameterConfiguration` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 419 | `var selfParam = new HMS.Entities.Areas.LIS.TestParameter` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 436 | `paramsByCode[selfCode] = new List<HMS.Entities.Areas.LIS.TestParameter> { selfParam };` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 464 | `private static List<HMS.Entities.Areas.LIS.LabTest> ResolveFamilyLabTests(` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 465 | `List<HMS.Entities.Areas.LIS.LabTest> allLabTests,` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 470 | `var result = new List<HMS.Entities.Areas.LIS.LabTest>();` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 615 | `dbContext.TestParameterReferenceRanges.Add(new HMS.Entities.Areas.LIS.TestParameterReferenceRange` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 996 | `HMS.Entities.Areas.LIS.LabTest lt,` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1066 | `dbContext.LabDepartments.Add(new HMS.Entities.Areas.LIS.LabDepartment` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1095 | `dbContext.Specimens.Add(new HMS.Entities.Areas.LIS.Specimen` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1136 | `dbContext.ContainerTypes.Add(new HMS.Entities.Areas.LIS.ContainerType` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1170 | `dbContext.SampleStatuses.Add(new HMS.Entities.Areas.LIS.SampleStatus` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1215 | `dbContext.ResultInterpretations.Add(new HMS.Entities.Areas.LIS.ResultInterpretation` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1248 | `dbContext.LabEquipments.Add(new HMS.Entities.Areas.LIS.Equipment` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1335 | `panel = new HMS.Entities.Areas.LIS.TestPanel` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1361 | `dbContext.PanelTests.Add(new HMS.Entities.Areas.LIS.PanelTest` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1402 | `var existingByName = new Dictionary<string, HMS.Entities.Areas.LIS.LabTest>(StringComparer.OrdinalIgnoreCase);` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 1469 | `await _labTestService.AddAsync(new HMS.Entities.Areas.LIS.LabTest` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 3140 | `var labResult = new HMS.Entities.Areas.LIS.LabResult` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 3594 | `var potassium = new HMS.Entities.Areas.LIS.LabResult` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 3621 | `var sodium = new HMS.Entities.Areas.LIS.LabResult` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 3646 | `var hemoglobin = new HMS.Entities.Areas.LIS.LabResult` |

**→ `PCARE` এর সাথে coupling (12 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/InvoiceController.cs` | 6 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/ACARE/Controllers/DoctorAppointmentController.cs` | 9 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/ACARE/Models/DoctorAppointmentModel.cs` | 11 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/ACARE/Models/DoctorAppointmentModel.cs` | 15 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/ACARE/Models/ConsulatationModel.cs` | 8 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/ACARE/Models/ConsulatationModel.cs` | 14 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 7 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 12 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 7 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 11 | `using HMS.Repository.Areas.PCARE.Contracts;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 15 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/ACARE/Seed/ServiceCategorySeed.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |

**→ `QUEUE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/DoctorAppointmentController.cs` | 11 | `using HMS.Entities.Areas.QUEUE.NotMapped;` |
| `view/Areas/ACARE/Controllers/DoctorAppointmentController.cs` | 18 | `using HMS.Web.Areas.QUEUE.Models;` |

**→ `RIS` এর সাথে coupling (19 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 41 | `private HMS.Services.Areas.RIS.Contracts.IRadStudyTypeService _radStudyTypeService;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 42 | `private HMS.Services.Areas.RIS.Contracts.IRadOrderService _radOrderService;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 76 | `_radStudyTypeService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.RIS.Contracts.IRadStudyTypeServi...` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 77 | `_radOrderService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.RIS.Contracts.IRadOrderService>();` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 327 | `HMS.Entities.Areas.RIS.RadStudyType study, BillingItem item, Guid invoiceId)` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1124 | `var imagingDeptIds = await HMS.Web.Areas.RIS.Services.ImagingStudyResolver` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1207 | `var imagingDeptIds = await HMS.Web.Areas.RIS.Services.ImagingStudyResolver` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1229 | `var resolver = await HMS.Web.Areas.RIS.Services.ImagingStudyResolver` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1249 | `var newOrders = new List<HMS.Entities.Areas.RIS.RadOrder>();` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1258 | `var order = new HMS.Entities.Areas.RIS.RadOrder` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1270 | `OrderStatus = HMS.Entities.Areas.RIS.RadOrderStatus.Ordered,` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 1271 | `Priority = HMS.Entities.Areas.RIS.RadOrderPriority.Routine,` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 42 | `private HMS.Services.Areas.RIS.Contracts.IRadStudyTypeService _radStudyTypeService;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 94 | `_radStudyTypeService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.RIS.Contracts.IRadStudyTypeServi...` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 889 | `&& HMS.Web.Areas.RIS.Services.RisMasterDataSeederService.StudyPrices` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 893 | `? HMS.Web.Areas.RIS.Services.RisMasterDataSeederService.StudyPrices[st.Code]` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 899 | `var isActive = st.Status == HMS.Entities.Areas.RIS.MasterStatus.Active;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 936 | `HMS.Entities.Areas.RIS.RadStudyType st,` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 959 | `HMS.Entities.Areas.RIS.RadStudyType st,` |

**→ `SVC` এর সাথে coupling (17 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Controllers/InvoiceController.cs` | 7 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Controllers/InvoiceController.cs` | 218 | `var svcs = new List<HMS.Entities.Areas.SVC.MedicalService>();` |
| `view/Areas/ACARE/Controllers/DoctorAppointmentController.cs` | 10 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/ACARE/Models/DoctorAppointmentModel.cs` | 12 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/DoctorAppointmentModel.cs` | 14 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/DoctorAppointmentModel.cs` | 16 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/ACARE/Models/ConsulatationModel.cs` | 9 | `using HMS.Entities.Areas.SVC.NotMapped;` |
| `view/Areas/ACARE/Models/ConsulatationModel.cs` | 15 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/ConsulatationModel.cs` | 17 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 8 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 13 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/InvoiceModel.cs` | 15 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 8 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 12 | `using HMS.Repository.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 16 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 18 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/ACARE/Seed/ServiceCategorySeed.cs` | 2 | `using HMS.Entities.Areas.SVC;` |

**→ `WBM` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACARE/Models/ChamberModel.cs` | 10 | `using HMS.Services.Areas.WBM.Contracts;` |
| `view/Areas/ACARE/Models/SeedModel.cs` | 3708 | `var facilitySeeder = Startup.AutofacContainer.Resolve<HMS.Web.Areas.WBM.Services.IFacilitySeederService>();` |

#### `ACC`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACC/Models/JournalEntryModel.cs` | 6 | `using HMS.Entities.Areas.ACARE;` |

**→ `PCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACC/Models/JournalEntryModel.cs` | 9 | `using HMS.Entities.Areas.PCARE;` |

**→ `SCM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACC/Models/InvoiceReceiveModel.cs` | 9 | `using HMS.Services.Areas.SCM.Contracts;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/ACC/Models/JournalEntryModel.cs` | 10 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/ACC/Models/JournalEntryModel.cs` | 14 | `using HMS.Services.Areas.SVC.Contracts;` |

#### `DCARE`

**→ `ACARE` এর সাথে coupling (11 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Controllers/DcareRegistrationController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/DCARE/Controllers/DcareRegistrationController.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 107 | `public IList<HMS.Entities.Areas.ACARE.Doctor> Doctors { get; set; }` |
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 108 | `= new List<HMS.Entities.Areas.ACARE.Doctor>();` |
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 314 | `var exists = await _db.Set<HMS.Entities.Areas.ACARE.Doctor>().AsNoTracking()` |
| `view/Areas/DCARE/Models/DcareOrdersPageModel.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/DCARE/Models/DcareReportsPageModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/DCARE/Models/DcareBillingPageModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/DCARE/Services/DcareDataSeederService.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/DCARE/Services/DcareDataSeederService.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `EMERG` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Controllers/DcareStoreController.cs` | 1 | `using HMS.Entities.Areas.EMERG;` |
| `view/Areas/DCARE/Models/DcareOrdersPageModel.cs` | 5 | `using HMS.Entities.Areas.EMERG;` |
| `view/Areas/DCARE/Models/DcareStorePageModel.cs` | 3 | `using HMS.Entities.Areas.EMERG;` |
| `view/Areas/DCARE/Services/DcareDataSeederService.cs` | 4 | `using HMS.Entities.Areas.EMERG;` |

**→ `FACILITY` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/DCARE/Models/DcareDashboardPageModel.cs` | 4 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/DCARE/Services/DcareDataSeederService.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 6 | `using HMS.Entities.Areas.HRM;` |
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 10 | `using HMS.Services.Areas.HRM.Contracts;` |

**→ `LIS` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Models/DcareOrdersPageModel.cs` | 40 | `public IList<HMS.Entities.Areas.LIS.LabTest> LabCatalog { get; set; } = new List<HMS.Entities.Areas.LIS.Lab...` |

**→ `SVC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Models/DcareBillingPageModel.cs` | 6 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/DCARE/Models/DcareStorePageModel.cs` | 4 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/DCARE/Services/DcareDataSeederService.cs` | 6 | `using HMS.Entities.Areas.SVC;` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DCARE/Models/DayCareStationModel.cs` | 11 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `DLY`

**→ `ACARE` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DLY/Controllers/DialysisPrescriptionController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/DLY/Controllers/DialysisPatientsController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/DLY/Controllers/DialysisPatientsController.cs` | 4 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/DLY/Services/DlyDemoDataSeederService.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/DLY/Services/DlyDemoDataSeederService.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `FACILITY` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DLY/Controllers/DialysisDashboardController.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/DLY/Models/DialysisScheduleModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/DLY/Models/DialysisDashboardModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/DLY/Services/DlyMasterDataSeederService.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/DLY/Services/DlyDemoDataSeederService.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |

**→ `LIS` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DLY/Models/DialysisMachinesModel.cs` | 5 | `using LisEquipment = HMS.Entities.Areas.LIS.Equipment;` |
| `view/Areas/DLY/Models/DialysisLabsModel.cs` | 3 | `using HMS.Entities.Areas.LIS;` |
| `view/Areas/DLY/Services/DlyMasterDataSeederService.cs` | 3 | `using HMS.Entities.Areas.LIS;` |
| `view/Areas/DLY/Services/DlyDemoDataSeederService.cs` | 16 | `using LisEntities = HMS.Entities.Areas.LIS;` |
| `view/Areas/DLY/Services/DlyExtendedSeederService.cs` | 3 | `using HMS.Entities.Areas.LIS;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/DLY/Services/DlyMasterDataSeederService.cs` | 4 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/DLY/Services/DlyExtendedSeederService.cs` | 4 | `using HMS.Entities.Areas.SVC;` |

#### `EMERG`

**→ `ACARE` এর সাথে coupling (17 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Controllers/PatientArrivalController.cs` | 42 | `var results = await new HMS.Web.Areas.ACARE.Models.RegistrationModel().SearchPatientsAsync(term);` |
| `view/Areas/EMERG/Controllers/EdDispositionController.cs` | 13 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/BayAssignmentModel.cs` | 97 | `private static string FormatName(HMS.Entities.Areas.ACARE.Patient p)` |
| `view/Areas/EMERG/Models/TriageAssessmentModel.cs` | 349 | `private static string FormatName(HMS.Entities.Areas.ACARE.Patient p)` |
| `view/Areas/EMERG/Models/BayPageModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/BayPageModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/EMERG/Models/EdDispositionModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/EdDispositionModel.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/EMERG/Models/EmergencyInvoiceModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/PatientArrivalPageModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/PatientArrivalPageModel.cs` | 10 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/EMERG/Models/EdOrderModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/EMERG/Models/EdOrderModel.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `FACILITY` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/EmergencyDashboardModel.cs` | 4 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/EmergencyCensusModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/BayPageModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/ArrivalSlipModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/EmergencyInvoiceModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/PatientArrivalPageModel.cs` | 6 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 10 | `using HMS.Services.Areas.HRM.Contracts;` |

**→ `LIS` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 4 | `using HMS.Entities.Areas.LIS;` |

**→ `OTM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/EdDispositionModel.cs` | 308 | `var otService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.OTM.Contracts.IOTRequestService>();` |

**→ `PAMS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/EmergencyAdmitModel.cs` | 4 | `using HMS.Entities.Areas.PAMS;` |
| `view/Areas/EMERG/Models/EmergencyAdmitModel.cs` | 6 | `using HMS.Services.Areas.PAMS.Contracts;` |

**→ `PCARE` এর সাথে coupling (16 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/TriageAssessmentModel.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/TriageAssessmentModel.cs` | 7 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 8 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 6 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 11 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/EMERG/Models/EmergencyStoreModel.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/EmergencyStoreModel.cs` | 7 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/EMERG/Models/EmergencyStoreModel.cs` | 65 | `var result = await _generalConfigService.GetAllUnitAsync(new HMS.Entities.Areas.PCARE.NotMapped.UnitQuery());` |
| `view/Areas/EMERG/Models/EmergencyInvoiceModel.cs` | 6 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/PatientArrivalPageModel.cs` | 7 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 6 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 10 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 1004 | `var unitMsg = await new HMS.Web.Areas.PCARE.Models.PcareSeedModel().SeedUnits();` |
| `view/Areas/EMERG/Models/EmergencyDischargeSummaryModel.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/EMERG/Models/EmergencyDischargeSummaryModel.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |

**→ `SVC` এর সাথে coupling (17 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 6 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 9 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 11 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/DoctorConsultationModel.cs` | 265 | `public async Task<IList<HMS.Entities.Areas.SVC.NotMapped.DrugBrandListItem>> SearchMedicinesAsync(string te...` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 12 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/InitialTreatmentModel.cs` | 14 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/EmergencyStoreModel.cs` | 5 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/EMERG/Models/EmergencyStoreModel.cs` | 8 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/EmergencyStoreModel.cs` | 10 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/EmergencyInvoiceModel.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/EMERG/Models/PatientArrivalPageModel.cs` | 8 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/EMERG/Models/PatientArrivalPageModel.cs` | 13 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 11 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 13 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/EMERG/Models/SeedModel.cs` | 1032 | `var pharmacyServices = await db.Set<HMS.Entities.Areas.SVC.MedicalService>()` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/EMERG/Models/ArrivalSlipModel.cs` | 5 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `FIN`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 5 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 9 | `using HMS.Web.Areas.ACARE.Models;` |

**→ `ACC` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 6 | `using HMS.Entities.Areas.ACC;` |
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 7 | `using HMS.Entities.Areas.ACC.NotMapped;` |
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 10 | `using HMS.Web.Areas.ACC.Models;` |

**→ `PCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 11 | `using HMS.Web.Areas.PCARE.Models;` |

**→ `SVC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/FIN/Controllers/FinancialReportsController.cs` | 12 | `using HMS.Web.Areas.SVC.Models;` |

#### `HCK`

**→ `ACARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/HCK/Controllers/DoctorReviewController.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/HCK/Controllers/NewHealthCheckBookingController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/HCK/Models/HckJourneyModels.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |

**→ `LIS` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/HCK/Services/HckMasterDataSeederService.cs` | 3 | `using HMS.Entities.Areas.LIS;` |

**→ `SVC` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/HCK/Controllers/PackageBuilderController.cs` | 2 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/HCK/Controllers/PackageBuilderController.cs` | 5 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/HCK/Models/HckJourneyModels.cs` | 4 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/HCK/Models/HckScreenModels.cs` | 3 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/HCK/Services/HckMasterDataSeederService.cs` | 4 | `using HMS.Entities.Areas.SVC;` |

#### `HRM`

**→ `ACARE` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/HRM/Models/DutyRosterPageModel.cs` | 4 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/HRM/Models/DutyRosterPageModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/HRM/Models/DoctorFeePageModel.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/HRM/Models/DoctorHonorariaPageModel.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/HRM/Models/RosterPlannerPageModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `FACILITY` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/HRM/Models/DutyRosterPageModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/HRM/Models/MyDutyPageModel.cs` | 49 | `public static string RoomLabel(HMS.Entities.Areas.FACILITY.Room room)` |
| `view/Areas/HRM/Models/MyDutyPageModel.cs` | 56 | `public static string UnitLabel(HMS.Entities.Areas.FACILITY.RoomUnit unit)` |
| `view/Areas/HRM/Models/RosterPlannerPageModel.cs` | 4 | `using HMS.Entities.Areas.FACILITY;` |

**→ `WBM` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/HRM/Models/DutyRosterPageModel.cs` | 11 | `using HMS.Services.Areas.WBM.Contracts;` |
| `view/Areas/HRM/Models/RosterPlannerPageModel.cs` | 10 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `IMS`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/IMS/Models/StockOutModel.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `ACC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/IMS/Controllers/StockOutController.cs` | 4 | `using HMS.Web.Areas.ACC.Models;` |

**→ `SCM` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/IMS/Controllers/StockOutController.cs` | 2 | `using HMS.Entities.Areas.SCM;` |
| `view/Areas/IMS/Models/StockOutModel.cs` | 5 | `using HMS.Entities.Areas.SCM;` |
| `view/Areas/IMS/Models/MaterialModel.cs` | 6 | `using HMS.Entities.Areas.SCM;` |

#### `Identity`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/Identity/Pages/Account/Login.cshtml.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |

#### `LIS`

**→ `ACARE` এর সাথে coupling (10 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/LIS/Controllers/CriticalResultController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 28 | `using Patient = HMS.Entities.Areas.ACARE.Patient;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 132 | `var apptNos = await _dbContext.Set<HMS.Entities.Areas.ACARE.Appointment>().AsNoTracking()` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 1815 | `HMS.Entities.Areas.ACARE.Patient patient = null;` |
| `view/Areas/LIS/Controllers/LabResultController.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/LIS/Controllers/LabResultController.cs` | 1255 | `HMS.Entities.Areas.ACARE.Patient patient = null;` |
| `view/Areas/LIS/Models/LabResultEntryVM.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/LIS/Models/LabOrderModel.cs` | 51 | `public HMS.Entities.Areas.ACARE.Institution Institution { get; set; }` |

**→ `DCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 138 | `var dcNos = await _dbContext.Set<HMS.Entities.Areas.DCARE.DayCareRegistration>().AsNoTracking()` |

**→ `EMERG` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 136 | `var arrNos = await _dbContext.Set<HMS.Entities.Areas.EMERG.EmergencyArrival>().AsNoTracking()` |

**→ `PAMS` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 7 | `using HMS.Services.Areas.PAMS.Contracts;` |

**→ `PCARE` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/LIS/Controllers/LabTestController.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/LIS/Controllers/LabTestController.cs` | 6 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 8 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 112 | `var investigations = await _dbContext.Set<HMS.Entities.Areas.PCARE.PatientInvestigation>()` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 134 | `var admNos = await _dbContext.Set<HMS.Entities.Areas.PCARE.PatientAdmission>().AsNoTracking()` |

**→ `SVC` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/LIS/Controllers/LabTestController.cs` | 3 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/LIS/Controllers/LabTestController.cs` | 7 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 9 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 158 | `HMS.Entities.Areas.SVC.MedicalService svc = null;` |
| `view/Areas/LIS/Controllers/LabOrderController.cs` | 205 | `HMS.Entities.Areas.SVC.MedicalService svc = null;` |

#### `OTM`

**→ `ACARE` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/OTM/Models/OtAcceptanceModel.cs` | 4 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/OTM/Models/OtAcceptanceModel.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 4 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 34 | `public List<HMS.Entities.Areas.ACARE.Doctor> DoctorOptions { get; set; } = new List<HMS.Entities.Areas.ACAR...` |
| `view/Areas/OTM/Models/CaseBookingModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/OTM/Models/CaseBookingModel.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/OTM/Models/OtmSeedModel.cs` | 4 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/OTM/Models/OtmSeedModel.cs` | 49 | `private static string FullName(HMS.Entities.Areas.ACARE.Patient p)` |

**→ `FACILITY` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/OTM/Models/OtChecklistModels.cs` | 66 | `public IList<HMS.Entities.Areas.FACILITY.Room> Theatres { get; set; } = new List<HMS.Entities.Areas.FACILIT...` |
| `view/Areas/OTM/Models/OtAcceptanceModel.cs` | 5 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 29 | `public List<HMS.Entities.Areas.FACILITY.Room> TheatreOptions { get; set; } = new List<HMS.Entities.Areas.FA...` |
| `view/Areas/OTM/Models/OtLiveStatusModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/OTM/Models/OtAcceptanceModel.cs` | 8 | `using HMS.Services.Areas.HRM.Contracts;` |

**→ `PCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/OTM/Models/PacuModel.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |

**→ `SVC` এর সাথে coupling (11 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/OTM/Models/PacuModel.cs` | 4 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/OTM/Models/PacuModel.cs` | 7 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/OTM/Models/PacuModel.cs` | 55 | `.Resolve<HMS.Services.Areas.SVC.Contracts.IMedicalServiceService>();` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 7 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 30 | `public List<HMS.Entities.Areas.SVC.MedicalService> ProcedureServiceOptions { get; set; } = new List<HMS.Ent...` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 131 | `.Resolve<HMS.Services.Areas.SVC.Contracts.IMedicalServiceService>();` |
| `view/Areas/OTM/Models/OTRequestModel.cs` | 167 | `.Resolve<HMS.Services.Areas.SVC.Contracts.IMedicalServiceService>();` |
| `view/Areas/OTM/Models/OtmSeedModel.cs` | 7 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/OTM/Models/OtmSeedModel.cs` | 273 | `var catService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.SVC.Contracts.IMedicalServiceCategoryS...` |
| `view/Areas/OTM/Models/OtmSeedModel.cs` | 274 | `var msService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.SVC.Contracts.IMedicalServiceService>();` |
| `view/Areas/OTM/Models/OtmSeedModel.cs` | 294 | `await msService.AddAsync(new HMS.Entities.Areas.SVC.MedicalService` |

#### `PAMS`

**→ `ACARE` এর সাথে coupling (23 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs` | 3 | `// using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs` | 313 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/ConsultationsController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PatientCostEstimationController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/EmergencyAdmissionsController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/RegisterPatientController.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PAMS/Controllers/RegisterPatientController.cs` | 4 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/AdvancePaymentController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PAMS/Controllers/AdvancePaymentController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/DoctorRoundController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Controllers/ActiveAdmissionController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PAMS/Controllers/ActiveAdmissionController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Models/AdmissionInvoiceModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 4 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 775 | `var acareSeed = new HMS.Web.Areas.ACARE.Models.SeedModel();` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 266 | `public IList<HMS.Entities.Areas.ACARE.PatientAdvancePayment> Advances { get; set; } = new List<HMS.Entities...` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 308 | `public IList<HMS.Entities.Areas.ACARE.PatientAdvancePayment> Advances { get; set; } = new List<HMS.Entities...` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 103 | `public IList<HMS.Entities.Areas.ACARE.Doctor> Doctors { get; set; }` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 104 | `= new List<HMS.Entities.Areas.ACARE.Doctor>();` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 296 | `var exists = await _db.Set<HMS.Entities.Areas.ACARE.Doctor>().AsNoTracking()` |

**→ `CSSD` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Models/PatientSterilizationModel.cs` | 2 | `using HMS.Entities.Areas.CSSD;` |
| `view/Areas/PAMS/Models/PatientSterilizationModel.cs` | 3 | `using HMS.Services.Areas.CSSD.Contracts;` |

**→ `EMERG` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Controllers/EmergencyAdmissionsController.cs` | 4 | `using HMS.Services.Areas.EMERG.Contracts;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 4 | `using HMS.Entities.Areas.EMERG;` |

**→ `FACILITY` এর সাথে coupling (12 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Controllers/PamsReportsController.cs` | 174 | `IList<HMS.Entities.Areas.FACILITY.RoomUnit> availableBeds)` |
| `view/Areas/PAMS/Controllers/PlannedAdmissionsController.cs` | 78 | `//                     Available = g.Count(b => b.Status == HMS.Entities.Areas.FACILITY.RoomUnitStatus.Avai...` |
| `view/Areas/PAMS/Controllers/PlannedAdmissionsController.cs` | 206 | `Available = g.Count(b => b.Status == HMS.Entities.Areas.FACILITY.RoomUnitStatus.Available)` |
| `view/Areas/PAMS/Models/WardStorePageModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/PAMS/Models/CostEstimationFormModel.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 205 | `public IList<HMS.Entities.Areas.FACILITY.RoomUnit> AvailableBeds { get; set; }` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 206 | `= new List<HMS.Entities.Areas.FACILITY.RoomUnit>();` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 273 | `public IList<HMS.Entities.Areas.FACILITY.RoomUnit> AvailableBeds { get; set; } = new List<HMS.Entities.Area...` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 747 | `public IList<HMS.Entities.Areas.FACILITY.RoomUnit> AvailableBeds { get; set; }` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 748 | `= new List<HMS.Entities.Areas.FACILITY.RoomUnit>();` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 4 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/PAMS/Services/PamsWardStoreSeederService.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 5 | `using HMS.Entities.Areas.HRM;` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 10 | `using HMS.Services.Areas.HRM.Contracts;` |

**→ `IMS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Models/WardStorePageModel.cs` | 4 | `using HMS.Entities.Areas.IMS;` |
| `view/Areas/PAMS/Services/PamsWardStoreSeederService.cs` | 7 | `using HMS.Services.Areas.IMS.Contracts;` |

**→ `LIS` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Controllers/PatientCostEstimationController.cs` | 3 | `using HMS.Services.Areas.LIS.Contracts;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 9 | `using HMS.Services.Areas.LIS.Contracts;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 542 | `// Decoupled from HMS.Entities.Areas.LIS so changes in the LIS branch` |

**→ `PCARE` এর সাথে coupling (43 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs` | 5 | `// using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs` | 312 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Controllers/PatientAdmissionRequestController.cs` | 315 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/BedAssignmentController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PreAdmissionWorkupController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PreAdmissionWorkupController.cs` | 198 | `HMS.Entities.Areas.PCARE.PatientAdmission admission,` |
| `view/Areas/PAMS/Controllers/ConsultationsController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/AdmissionChecklistController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PamsReportsController.cs` | 3 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PamsReportsController.cs` | 83 | `IList<HMS.Entities.Areas.PCARE.PatientAdmission> admissions,` |
| `view/Areas/PAMS/Controllers/PamsReportsController.cs` | 127 | `IList<HMS.Entities.Areas.PCARE.PatientAdmission> inRange)` |
| `view/Areas/PAMS/Controllers/PamsReportsController.cs` | 150 | `IList<HMS.Entities.Areas.PCARE.PatientAdmission> exits,` |
| `view/Areas/PAMS/Controllers/PatientCostEstimationController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/EmergencyAdmissionsController.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Controllers/EmergencyAdmissionsController.cs` | 6 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PlannedAdmissionsController.cs` | 2 | `// using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PlannedAdmissionsController.cs` | 130 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/CurrentInpatientsController.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Controllers/CurrentInpatientsController.cs` | 6 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/RegisterPatientController.cs` | 6 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PamsDashboardController.cs` | 3 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/AdmissionVitalsController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/AdmissionLabOrderController.cs` | 2 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/AdvancePaymentController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/DoctorRoundController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/PatientOrientationController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/MedicineAdministrationController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/ActiveAdmissionController.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/FinancialClearanceController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Controllers/ClinicalChartController.cs` | 2 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Models/DrugModel.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Models/AdmissionInvoiceModel.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Models/AdmissionInvoiceModel.cs` | 9 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 6 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 11 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 6 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 10 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 119 | `public IList<HMS.Entities.Areas.PCARE.PatientInvestigation> OrderedTests { get; set; }` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 120 | `= new List<HMS.Entities.Areas.PCARE.PatientInvestigation>();` |
| `view/Areas/PAMS/Models/AdmissionItemUsageModel.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Models/AdmissionItemUsageModel.cs` | 6 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 7 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 12 | `using HMS.Services.Areas.PCARE.Contracts;` |

**→ `SVC` এর সাথে coupling (10 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Controllers/PatientCostEstimationController.cs` | 6 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PAMS/Controllers/PatientCostEstimationController.cs` | 8 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PAMS/Models/AdmissionInvoiceModel.cs` | 6 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 12 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PAMS/Models/PamsSeedModel.cs` | 14 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 7 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 11 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PAMS/Models/PamsWorkflowModels.cs` | 13 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PAMS/Services/PamsWardStoreSeederService.cs` | 4 | `using HMS.Entities.Areas.SVC;` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PAMS/Models/NurseStationModel.cs` | 13 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `PCARE`

**→ `ACARE` এর সাথে coupling (59 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Controllers/SeedController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Controllers/SeedController.cs` | 3 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/PCARE/Controllers/SeedController.cs` | 4 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Controllers/GenericTypeMedicineController.cs` | 2 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/PCARE/Controllers/GenericTypeMedicineController.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Controllers/GenericTypeMedicineController.cs` | 4 | `using HMS.Web.Areas.ACARE.Controllers;` |
| `view/Areas/PCARE/Controllers/GenericTypeMedicineController.cs` | 5 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Controllers/DoctorProfileController.cs` | 10 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Controllers/DoctorProfileController.cs` | 14 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Controllers/BedStatusController.cs` | 4 | `using HMS.Web.Areas.ACARE.Controllers;` |
| `view/Areas/PCARE/Controllers/PatientChartDisplayOrderController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Controllers/PatientExerciseController.cs` | 8 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Controllers/PrescriptionController.cs` | 8 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Controllers/PrescriptionController.cs` | 13 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Controllers/ConsultationController.cs` | 12 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Controllers/ConsultationController.cs` | 13 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Controllers/ConsultationController.cs` | 19 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PatientModalityModel.cs` | 13 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PatientModalityModel.cs` | 14 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/PatientHealthInsuranceModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PcareSeedModel.cs` | 5 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/PcareSeedModel.cs` | 6 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/PCARE/Models/PcareSeedModel.cs` | 11 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/LabResultModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PatientChartModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/InfectionCategoryTypeModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/InfectionCategoryTypeModel.cs` | 4 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/InfectionCategoryTypeModel.cs` | 10 | `using HMS.Services.Areas.ACARE;` |
| `view/Areas/PCARE/Models/InfectionCategoryTypeModel.cs` | 12 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/PCARE/Models/DiagnosisDepartmentModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/ProcedureModel.cs` | 5 | `using HMS.Services.Areas.ACARE;` |
| `view/Areas/PCARE/Models/DoctorProfileModel.cs` | 6 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/DoctorProfileModel.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PatientAdmissionModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/TumorBoardModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/ImmunizationModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/ModalityModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/ModalityModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/GenericTypeMedicineModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/GenericTypeMedicineModel.cs` | 4 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/PCARE/Models/CustomerModel.cs` | 3 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/PCARE/Models/CustomerModel.cs` | 4 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/CustomerModel.cs` | 7 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/CustomerModel.cs` | 9 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 20 | `using static HMS.Web.Areas.ACARE.Models.DoctorRegistrationModel;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 22 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 23 | `using HMS.Services.Areas.ACARE;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 36 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PCARE/Models/HealthInsuranceModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/HealthInsuranceModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PatientFluidBalanceModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/PatientExerciseModel.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PCARE/Models/PatientExerciseModel.cs` | 7 | `using HMS.Services.Areas.ACARE;` |
| `view/Areas/PCARE/Models/PatientExerciseModel.cs` | 8 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/ProcedureRecordingModel.cs` | 5 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PCARE/Models/GenericTypeModel.cs` | 5 | `using HMS.Services.Areas.ACARE;` |
| `view/Areas/PCARE/Models/DiagnosisTestModel.cs` | 9 | `using HMS.Services.Areas.ACARE;` |
| `view/Areas/PCARE/Models/DiagnosisTestModel.cs` | 10 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `ACC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Controllers/BedStatusController.cs` | 5 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/PCARE/Models/BedStatusModel.cs` | 8 | `using HMS.Web.Areas.ACC.Models;` |

**→ `HRM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 149 | `.Resolve<HMS.Services.Areas.HRM.Contracts.IHrmComplianceService>();` |

**→ `LIS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 5 | `using HMS.Entities.Areas.LIS;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 10 | `using HMS.Services.Areas.LIS.Contracts;` |

**→ `QUEUE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Controllers/ConsultationController.cs` | 15 | `using HMS.Entities.Areas.QUEUE.NotMapped;` |
| `view/Areas/PCARE/Controllers/ConsultationController.cs` | 16 | `using HMS.Web.Areas.QUEUE.Models;` |

**→ `RIS` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 7 | `using HMS.Entities.Areas.RIS;` |
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 8 | `using HMS.Services.Areas.RIS.Contracts;` |

**→ `SVC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PCARE/Models/PrescriptionModel.cs` | 664 | `public async Task<List<HMS.Entities.Areas.SVC.NotMapped.DrugBrandListItem>> GetPaginatedMedicinesAsync(Medi...` |

#### `PHAR`

**→ `ACARE` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PHAR/Controllers/PurchaseMedicineController.cs` | 2 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/PHAR/Models/PharmacySaleModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PHAR/Models/PurchaseMedicineModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PHAR/Models/PharmacyCustomerInvoicePaymentModel.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PHAR/Models/PharmacyCustomerAdvancePaymentModel.cs` | 10 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `ACC` এর সাথে coupling (6 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PHAR/Controllers/PharmacyCustomerInvoicePaymentController.cs` | 4 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/PHAR/Controllers/PharmacyCustomerPaymentController.cs` | 4 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/PHAR/Controllers/PharmacySaleController.cs` | 8 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/PHAR/Models/PharmacyCustomerInvoicePaymentModel.cs` | 4 | `using HMS.Entities.Areas.ACC;` |
| `view/Areas/PHAR/Models/PharmacyCustomerInvoicePaymentModel.cs` | 10 | `using HMS.Services.Areas.ACC.Contracts;` |
| `view/Areas/PHAR/Models/PharmacyCustomerAdvancePaymentModel.cs` | 5 | `using HMS.Entities.Areas.ACC;` |

**→ `SCM` এর সাথে coupling (7 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PHAR/Controllers/PharmacySaleController.cs` | 6 | `using HMS.Entities.Areas.SCM;` |
| `view/Areas/PHAR/Controllers/PharmacySaleController.cs` | 10 | `using HMS.Web.Areas.SCM.Models;` |
| `view/Areas/PHAR/Models/PharmacyCustomerInvoicePaymentModel.cs` | 7 | `using HMS.Entities.Areas.SCM;` |
| `view/Areas/PHAR/Models/PharmacyCustomerInvoicePaymentModel.cs` | 12 | `using HMS.Services.Areas.SCM.Contracts;` |
| `view/Areas/PHAR/Models/PharmacyCustomerAdvancePaymentModel.cs` | 8 | `using HMS.Entities.Areas.SCM;` |
| `view/Areas/PHAR/Models/PharmacyCustomerAdvancePaymentModel.cs` | 12 | `using HMS.Services.Areas.SCM.Contracts;` |
| `view/Areas/PHAR/Services/PharDemoDataSeederService.cs` | 9 | `using HMS.Entities.Areas.SCM;` |

#### `PKGC`

**→ `ACARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PKGC/Models/CounsellingVM.cs` | 9 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `PCARE` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PKGC/Models/PackageVM.cs` | 7 | `using HMS.Services.Areas.PCARE.Contracts;` |

**→ `SVC` এর সাথে coupling (7 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PKGC/Controllers/PackageListController.cs` | 1 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/PKGC/Controllers/PackageListController.cs` | 2 | `using HMS.Entities.Areas.SVC.NotMapped;` |
| `view/Areas/PKGC/Controllers/PackageListController.cs` | 4 | `using HMS.Web.Areas.SVC.Models;` |
| `view/Areas/PKGC/Models/PackageVM.cs` | 4 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/PKGC/Models/PackageVM.cs` | 5 | `using HMS.Entities.Areas.SVC.NotMapped;` |
| `view/Areas/PKGC/Models/PackageVM.cs` | 8 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PKGC/Models/CounsellingVM.cs` | 11 | `using HMS.Services.Areas.SVC.Contracts;` |

#### `PP`

**→ `ACARE` এর সাথে coupling (30 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PP/Controllers/MyReviewsController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/PortalControllerBase.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Controllers/PortalControllerBase.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/MyAppointmentsController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/MyConsultationsController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/FindDoctorController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/FamilyMembersController.cs` | 18 | `private readonly HMS.Services.Areas.ACARE.Contracts.IRegistrationService _registration;` |
| `view/Areas/PP/Controllers/FamilyMembersController.cs` | 24 | `HMS.Services.Areas.ACARE.Contracts.IRegistrationService registration) : base(currentPatient)` |
| `view/Areas/PP/Controllers/MyBillsController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/MyHealthController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Controllers/ProfileController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/PP/Models/MyPrescriptionsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/FindDoctorModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/FamilyMembersModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyReviewsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MedicineScheduleModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/ProfileModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyLabReportsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/ChatSupportModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyHealthModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyAppointmentsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyBillsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/EmergencyModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/OrderMedicineModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyConsultationsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyInsuranceModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/MyHealthRecordsModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/NotificationsModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/OrderLabTestModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/PP/Models/HealthCheckPackagesModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |

**→ `LIS` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PP/Controllers/MyHealthRecordsController.cs` | 3 | `using HMS.Services.Areas.LIS.Contracts;` |
| `view/Areas/PP/Controllers/OrderLabTestController.cs` | 2 | `using HMS.Entities.Areas.LIS;` |
| `view/Areas/PP/Controllers/OrderLabTestController.cs` | 3 | `using HMS.Services.Areas.LIS.Contracts;` |
| `view/Areas/PP/Controllers/MyLabReportsController.cs` | 2 | `using HMS.Services.Areas.LIS.Contracts;` |
| `view/Areas/PP/Controllers/MyHealthController.cs` | 3 | `using HMS.Services.Areas.LIS.Contracts;` |
| `view/Areas/PP/Models/MyLabReportsModel.cs` | 2 | `using HMS.Entities.Areas.LIS;` |
| `view/Areas/PP/Models/MyHealthRecordsModel.cs` | 3 | `using HMS.Entities.Areas.LIS;` |
| `view/Areas/PP/Models/OrderLabTestModel.cs` | 2 | `using HMS.Entities.Areas.LIS;` |

**→ `PCARE` এর সাথে coupling (16 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PP/Controllers/MyHealthRecordsController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/MyInsuranceController.cs` | 3 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/MyPrescriptionsController.cs` | 1 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/MyConsultationsController.cs` | 3 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/EmergencyController.cs` | 1 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/MedicineScheduleController.cs` | 3 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/OrderMedicineController.cs` | 3 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Controllers/MyHealthController.cs` | 4 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/PP/Models/MyPrescriptionsModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/MedicineScheduleModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/MyHealthModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/EmergencyModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/OrderMedicineModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/MyConsultationsModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/MyInsuranceModel.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/PP/Models/MyHealthRecordsModel.cs` | 4 | `using HMS.Entities.Areas.PCARE;` |

**→ `SVC` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/PP/Controllers/HealthCheckPackagesController.cs` | 2 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/PP/Models/HealthCheckPackagesModel.cs` | 2 | `using HMS.Entities.Areas.SVC;` |

#### `QUEUE`

**→ `ACARE` এর সাথে coupling (19 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/QUEUE/Controllers/QueueCounterController.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/QUEUE/Controllers/QueueCounterController.cs` | 7 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/QUEUE/Controllers/QueueCounterController.cs` | 18 | `namespace HMS.Web.Areas.ACARE.Controllers` |
| `view/Areas/QUEUE/Controllers/QueueServiceController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/QUEUE/Controllers/QueueServiceController.cs` | 3 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/QUEUE/Controllers/QueueServiceController.cs` | 7 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/QUEUE/Controllers/QueueServiceController.cs` | 17 | `namespace HMS.Web.Areas.ACARE.Controllers` |
| `view/Areas/QUEUE/Controllers/TicketController.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/QUEUE/Controllers/TicketController.cs` | 3 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/QUEUE/Controllers/TicketController.cs` | 7 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/QUEUE/Controllers/TicketController.cs` | 18 | `namespace HMS.Web.Areas.ACARE.Controllers` |
| `view/Areas/QUEUE/Controllers/TokenCallController.cs` | 3 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/QUEUE/Controllers/TokenCallController.cs` | 4 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/QUEUE/Controllers/TokenCallController.cs` | 8 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/QUEUE/Controllers/TokenCallController.cs` | 18 | `namespace HMS.Web.Areas.ACARE.Controllers` |
| `view/Areas/QUEUE/Models/TicketModel.cs` | 13 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/QUEUE/Models/TokenCallModel.cs` | 13 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/QUEUE/Models/QueueModel.cs` | 13 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/QUEUE/Models/QueueCounterModel.cs` | 12 | `using HMS.Entities.Areas.ACARE.NotMapped;` |

**→ `ACC` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/QUEUE/Controllers/QueueCounterController.cs` | 8 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/QUEUE/Models/TicketModel.cs` | 8 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/QUEUE/Models/TokenCallModel.cs` | 8 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/QUEUE/Models/QueueModel.cs` | 8 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/QUEUE/Models/QueueCounterModel.cs` | 7 | `using HMS.Web.Areas.ACC.Models;` |

#### `RIS`

**→ `ACARE` এর সাথে coupling (4 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/RIS/Controllers/OrderScheduleController.cs` | 2 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/RIS/Models/RadOrderModel.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/RIS/Models/RadReportModel.cs` | 34 | `public HMS.Entities.Areas.ACARE.Institution Institution { get; set; }` |
| `view/Areas/RIS/Services/RadOrderSeederService.cs` | 1 | `using HMS.Entities.Areas.ACARE;` |

**→ `LIS` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/RIS/Services/ImagingStudyResolver.cs` | 1 | `using HMS.Entities.Areas.LIS;` |

#### `SCM`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SCM/Models/DiscountModel.cs` | 3 | `using HMS.Entities.Areas.ACARE.NotMapped;` |
| `view/Areas/SCM/Models/DiscountModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `ACC` এর সাথে coupling (12 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SCM/Controllers/ScmSeedController.cs` | 1 | `﻿using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/SCM/Controllers/InvoiceReceiveController.cs` | 4 | `using HMS.Entities.Areas.ACC.NotMapped;` |
| `view/Areas/SCM/Controllers/InvoiceReceiveController.cs` | 5 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/SCM/Controllers/GoodsReceiveController.cs` | 4 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/SCM/Controllers/PurchaseOrderController.cs` | 5 | `using HMS.Web.Areas.ACC.Models;` |
| `view/Areas/SCM/Models/VendorCustomerPaymentModel.cs` | 4 | `using HMS.Entities.Areas.ACC;` |
| `view/Areas/SCM/Models/VendorCustomerPaymentModel.cs` | 5 | `using HMS.Entities.Areas.ACC.NotMapped;` |
| `view/Areas/SCM/Models/VendorCustomerPaymentModel.cs` | 8 | `using HMS.Services.Areas.ACC.Contracts;` |
| `view/Areas/SCM/Models/SCMSeedModel.cs` | 6 | `using HMS.Entities.Areas.ACC;` |
| `view/Areas/SCM/Models/VendorModel.cs` | 7 | `using HMS.Services.Areas.ACC.Contracts;` |
| `view/Areas/SCM/Models/ValuationClassTransactionModel.cs` | 4 | `using HMS.Services.Areas.ACC.Contracts;` |
| `view/Areas/SCM/Models/VendorCategoryModel.cs` | 8 | `using HMS.Services.Areas.ACC.Contracts;` |

**→ `Inventory` এর সাথে coupling (9 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SCM/Controllers/SupplierController.cs` | 7 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/BudgetLimitationController.cs` | 8 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/MaterialReceiptNotesController.cs` | 8 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/DailyReceiptController.cs` | 8 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/BillingStructuresController.cs` | 7 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/ProcurementTermsController.cs` | 7 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/CentralPurchaseOrderController.cs` | 8 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/TaxStructuresController.cs` | 7 | `namespace HMS.Web.Areas.Inventory.Controllers` |
| `view/Areas/SCM/Controllers/GoodsInspectionNotesController.cs` | 8 | `namespace HMS.Web.Areas.Inventory.Controllers` |

**→ `OTM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SCM/Controllers/PREoqWorkbenchController.cs` | 9 | `namespace HMS.Web.Areas.OTM.Controllers` |

#### `SVC`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SVC/Controllers/ServiceGroupController.cs` | 7 | `using HMS.Web.Areas.ACARE.Models;` |
| `view/Areas/SVC/Models/MedicalServiceModel.cs` | 13 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `ACC` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SVC/Models/ServingCategoryModel.cs` | 6 | `using HMS.Services.Areas.ACC.Contracts;` |

**→ `LIS` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SVC/Models/ServiceGroupModel.cs` | 8 | `using HMS.Services.Areas.LIS.Contracts;` |

**→ `PCARE` এর সাথে coupling (17 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/SVC/Controllers/MedicalServiceController.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/SVC/Controllers/MedicalServiceController.cs` | 5 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/SVC/Controllers/MedicalServiceController.cs` | 7 | `using HMS.Web.Areas.PCARE.Models;` |
| `view/Areas/SVC/Controllers/ServiceGroupController.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/SVC/Controllers/ServiceGroupController.cs` | 5 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/SVC/Controllers/MedicalServiceCategoryController.cs` | 2 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/SVC/Controllers/MedicalServiceCategoryController.cs` | 4 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/SVC/Controllers/MedicalServiceCategoryController.cs` | 6 | `using HMS.Web.Areas.PCARE.Models;` |
| `view/Areas/SVC/Models/MedicalServiceModel.cs` | 5 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/SVC/Models/MedicalServiceModel.cs` | 7 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/SVC/Models/MedicalServiceModel.cs` | 14 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/SVC/Models/ServingCategoryModel.cs` | 16 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/SVC/Models/ServingCategoryModel.cs` | 18 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/SVC/Models/ServiceGroupModel.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/SVC/Models/ServiceGroupModel.cs` | 5 | `using HMS.Entities.Areas.PCARE.NotMapped;` |
| `view/Areas/SVC/Models/ServiceGroupModel.cs` | 9 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/SVC/Services/DrugCatalogSeederService.cs` | 1 | `using HMS.Entities.Areas.PCARE;` |

#### `TRANS`

**→ `ACARE` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/TRANS/Controllers/BloodRequestsController.cs` | 3 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/TRANS/Controllers/BloodRequestsController.cs` | 134 | `HMS.Entities.Areas.ACARE.Patient patient = null;` |

**→ `FACILITY` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/TRANS/Controllers/BloodRequestsController.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/TRANS/Models/BloodRequestModel.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |

**→ `WBM` এর সাথে coupling (1 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/TRANS/Controllers/BloodRequestsController.cs` | 5 | `using HMS.Services.Areas.WBM.Contracts;` |

#### `WBM`

**→ `ACARE` এর সাথে coupling (6 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Models/RouteSlipModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/WBM/Models/RouteSlipModel.cs` | 4 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/WBM/Models/WardModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/WBM/Models/WardModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |
| `view/Areas/WBM/Models/RoomModel.cs` | 2 | `using HMS.Entities.Areas.ACARE;` |
| `view/Areas/WBM/Models/RoomModel.cs` | 6 | `using HMS.Services.Areas.ACARE.Contracts;` |

**→ `FACILITY` এর সাথে coupling (17 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Controllers/ServiceLocationController.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Controllers/ServiceLocationController.cs` | 2 | `using HMS.Entities.Areas.FACILITY.NotMapped;` |
| `view/Areas/WBM/Controllers/RoomUnitsController.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/NurseStationMapModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/WardModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/FloorModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/BedMapModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/MasterDataModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/BuildingModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/ServiceLocationModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/ServiceLocationModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY.NotMapped;` |
| `view/Areas/WBM/Models/RoomUnitModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/WbmDashboardModel.cs` | 2 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/BedAllocationModel.cs` | 4 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Models/RoomModel.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Services/FacilitySeederService.cs` | 3 | `using HMS.Entities.Areas.FACILITY;` |
| `view/Areas/WBM/Services/WbmDataSeederService.cs` | 1 | `using HMS.Entities.Areas.FACILITY;` |

**→ `HRM` এর সাথে coupling (8 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Models/NurseStationMapModel.cs` | 143 | `var roster = Startup.AutofacContainer.Resolve<HMS.Services.Areas.HRM.Contracts.IDutyRosterService>();` |
| `view/Areas/WBM/Models/WardModel.cs` | 133 | `var rosterService = Startup.AutofacContainer.Resolve<HMS.Services.Areas.HRM.Contracts.IDutyRosterService>();` |
| `view/Areas/WBM/Models/BedMapModel.cs` | 322 | `var roster = Startup.AutofacContainer.Resolve<HMS.Services.Areas.HRM.Contracts.IDutyRosterService>();` |
| `view/Areas/WBM/Models/BedMapModel.cs` | 343 | `var roster = Startup.AutofacContainer.Resolve<HMS.Services.Areas.HRM.Contracts.IDutyRosterService>();` |
| `view/Areas/WBM/Models/BedAllocationModel.cs` | 250 | `var roster = Startup.AutofacContainer.Resolve<HMS.Services.Areas.HRM.Contracts.IDutyRosterService>();` |
| `view/Areas/WBM/Models/BedAllocationModel.cs` | 301 | `var roster = Startup.AutofacContainer.Resolve<HMS.Services.Areas.HRM.Contracts.IDutyRosterService>();` |
| `view/Areas/WBM/Services/FacilitySeederService.cs` | 833 | `_db.DutyRosters.Add(new HMS.Entities.Areas.HRM.DutyRoster` |
| `view/Areas/WBM/Services/FacilitySeederService.cs` | 1050 | `_db.DutyRosters.Add(new HMS.Entities.Areas.HRM.DutyRoster` |

**→ `PAMS` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Models/BedMapModel.cs` | 3 | `using HMS.Services.Areas.PAMS.Contracts;` |
| `view/Areas/WBM/Models/BedMapModel.cs` | 154 | `var active = activeTask.Result ?? new List<HMS.Entities.Areas.PAMS.BedAllocation>();` |
| `view/Areas/WBM/Models/WbmDashboardModel.cs` | 3 | `using HMS.Services.Areas.PAMS.Contracts;` |
| `view/Areas/WBM/Models/WbmDashboardModel.cs` | 70 | `var occupiedUnitIds = (activeTask.Result ?? new List<HMS.Entities.Areas.PAMS.BedAllocation>())` |
| `view/Areas/WBM/Models/BedAllocationModel.cs` | 5 | `using HMS.Services.Areas.PAMS.Contracts;` |

**→ `PCARE` এর সাথে coupling (3 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Models/ServiceLocationModel.cs` | 5 | `using HMS.Services.Areas.PCARE.Contracts;` |
| `view/Areas/WBM/Models/RoomUnitModel.cs` | 3 | `using HMS.Entities.Areas.PCARE;` |
| `view/Areas/WBM/Models/RoomUnitModel.cs` | 7 | `using HMS.Services.Areas.PCARE.Contracts;` |

**→ `ROUTING` এর সাথে coupling (2 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Models/RouteSlipModel.cs` | 3 | `using HMS.Entities.Areas.ROUTING;` |
| `view/Areas/WBM/Models/RouteSlipModel.cs` | 5 | `using HMS.Services.Areas.ROUTING.Contracts;` |

**→ `SVC` এর সাথে coupling (5 লাইন):**

| ফাইল | লাইন | কোড |
|---|---|---|
| `view/Areas/WBM/Models/ServiceLocationModel.cs` | 6 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/WBM/Models/ServiceLocationModel.cs` | 9 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/WBM/Models/RoomUnitModel.cs` | 4 | `using HMS.Entities.Areas.SVC;` |
| `view/Areas/WBM/Models/RoomUnitModel.cs` | 8 | `using HMS.Services.Areas.SVC.Contracts;` |
| `view/Areas/WBM/Models/RoomUnitModel.cs` | 11 | `using HMS.Services.Areas.SVC.Contracts;` |

---

## ৫. সুপারিশকৃত Refactor অগ্রাধিকার

| ধাপ | কাজ | কেন |
|---|---|---|
| ১ | `ACARE ↔ ACC ↔ SVC ↔ PCARE` circular cluster ভাঙুন — Interface/Gateway + Composition Root প্যাটার্ন প্রয়োগ করুন | সবচেয়ে বেশি মডিউলকে প্রভাবিত করছে, ভবিষ্যতে যেকোনো microservice extraction এর প্রধান বাধা |
| ২ | Repo layer এ যেসব `.Include().ThenInclude()` অন্য মডিউলের entity পর্যন্ত যাচ্ছে, সেগুলো DTO Projection দিয়ে replace করুন | Entity graph coupling ডাটাবেস schema পর্যন্ত জোড়া লাগিয়ে দেয় |
| ৩ | Service layer এ যেসব জায়গায় এক মডিউল অন্য মডিউলের entity সরাসরি `_db.Set<T>()` দিয়ে লিখছে (যেমন PAMS→LIS), সেগুলোকে Domain Event বা Gateway Interface দিয়ে decouple করুন | Business rule ownership ভুল জায়গায় চলে যাচ্ছে |
| ৪ | View layer এর coupling গুলো সবার শেষে দেখুন — এখানে অনেক reference স্বাভাবিক composition (Controller একাধিক মডিউলের ডেটা দেখাচ্ছে) | তুলনামূলক কম ঝুঁকিপূর্ণ, জরুরি নয় |

---

*এই রিপোর্টটি স্বয়ংক্রিয় regex-based স্ক্যান থেকে তৈরি। refactor করার আগে প্রতিটি finding manually verify করে নিন — বিশেষত shared master data (FACILITY এর মতো) ইচ্ছাকৃত কিনা তা যাচাই করুন।*