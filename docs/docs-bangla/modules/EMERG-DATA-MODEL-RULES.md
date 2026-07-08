# EMERG — Data Model Rules (LOCKED)

**Companion to:** [EMERG.md](EMERG.md)
**Status:** 🔒 Locked 2026-06-14 — source-of-truth + denormalization নীতি
**Decision:** Option 1 — *এখন redundant table/column মুছব না; নিয়ম freeze করে দিচ্ছি যেন redundancy আর না বাড়ে।*

> **বাংলা TL;DR:** `EmergencyArrival` = এক ER ভিজিটের একমাত্র পরিচয়। প্রতিটা তথ্যের একটাই "আসল" জায়গা আছে (নিচের টেবিল)। বাকি জায়গায় যা আছে সেগুলো শুধু **copy** — নতুন copy column আর যোগ করা হবে না, আর live value সবসময় আসল উৎস থেকে পড়তে হবে।

---

## 1. এই ডক কেন আছে

একটা schema review তে দেখা গেল একই descriptive value অনেক টেবিলে কপি করা —
`EsiLevel` আর `BayCode` প্রতিটা **৪**টা টেবিলে আছে; `PatientName` / `Mrn` /
`ChiefComplaint` প্রতিটা **৩**টা করে। একটা টেবিল (`EmergencyPatient`) ১০০% derived
cache। আমরা এগুলো একটা live feature branch এ **টেনে বের করছি না**। বরং এই
ডক freeze করছে *প্রতিটা fact আসলে কোথায় থাকে* যাতে নতুন কোড source থেকে পড়ে
আর কেউ ৫ম copy যোগ না করে।

---

## 2. Single source of truth (প্রতি fact এর canonical owner)

| Fact | Canonical owner (এখান থেকে পড়ুন) | যে denormalized copy গুলো আছে (live truth ভাববেন না) |
|---|---|---|
| Patient name, MRN, Age, Gender | `Patient` (ACARE) — `Patient.PatientID` = MRN | `TriageAssessment`, `BayAssignment`, `EmergencyPatient` |
| ER visit identity: token, arrival time, mode, MLC, resus, **current Status** | **`EmergencyArrival`** | `EmergencyPatient.CurrentState` `Status` এর প্রতিফলন |
| Chief complaint | `EmergencyArrival.ChiefComplaint` | `TriageAssessment.ChiefComplaint`, `BayAssignment.Complaint` |
| ESI level / triage category / pain / vitals | `TriageAssessment` (+ `TriageVital`) | `EmergencyArrival.EsiLevel`, `BayAssignment.EsiLevel`, `EmergencyPatient.EsiLevel` |
| Bed / bay + label | `BayAssignment` (current) → `FACILITY.RoomUnit` (master); `BayCode` = `RoomUnit.UnitLabel` | `EmergencyArrival.BayCode`, `TriageAssessment.BayCode`, `EmergencyPatient.BayCode` |
| Room | `FACILITY.Room`; current `EmergencyArrival.RoomId` / `BayAssignment.RoomId` এ | কয়েকটা টেবিলে `RoomNumber` text |
| Attending doctor | `Doctor` (ACARE); current assignment `EmergencyArrival.DoctorId` এ | `EmergencyPatient.DoctorName`, `BayAssignment.Doctor` (string) |
| Orders (lab/imaging/med/procedure) | `EdOrder` | — |
| Disposition decision | `EdDisposition` | — |
| Billing | ACARE `Invoice` / `BillingItem` | — |

---

## 3. নিয়মগুলো

1. **`EmergencyArrival` হলো hub + identity।** এক ER ভিজিটে এক row। এর
   `Status` ই authoritative current state। প্রতিটা clinical টেবিল
   `EmergencyArrivalId` দিয়ে ফিরে FK করে।

2. **FK column ঠিক আছে — রাখুন।** প্রতিটা টেবিলে `PatientId`, `ArrivalId`, `DoctorId`,
   `BayId` হলো foreign key (copy নয়); এগুলো query কে deep join এড়াতে দেয়। এগুলো
   redundancy সমস্যা *নয়*।

3. **Denormalized *descriptive* copy শুধু log/history টেবিলে immutable snapshot
   হিসেবেই অনুমোদিত** (যেমন `BayAssignment` assign-time এ `PatientName` /
   `Complaint` / `BayCode` ধরে রাখে)। এগুলো "তখন যা ছিল" রেকর্ড করে আর
   **কখনোই** live value হিসেবে পড়া যাবে না।

4. **যেকোনো live/current value § ২ এর canonical owner থেকে** FK দিয়ে পড়ুন —
   copy থেকে নয়। যেমন current ESI → `TriageAssessment`, না
   `EmergencyArrival.EsiLevel`।

5. **নতুন কোনো denormalized descriptive column নয়।** name, MRN, ESI, complaint,
   bay code ইত্যাদির আরেকটা copy `EmergencyArrival` / `TriageAssessment`
   / `BayAssignment` এ যোগ করবেন না। display এর জন্য দরকার হলে owner এ join করুন।

6. **`EmergencyPatient` একটা derived read-model (ডাক্তারের board cache), source of
   truth নয়।** এটা `EmergencyArrival` + সর্বশেষ `TriageAssessment` + active
   `BayAssignment` থেকে `EmergencyPatientModel.EnsureActiveArrivalsTrackedAsync()`
   দিয়ে rebuild হয়। এটাকে extend **করবেন না**, আর এতে এমন কিছু store
   **করবেন না** যা derivable নয়। এটা ভবিষ্যতে query/view দিয়ে replace হওয়ার
   candidate — নতুন dependency এর ওপর রাখবেন না।

7. **`EdReassessment`** যেমন আছে তেমনই থাকবে (এটা original + নতুন
   `TriageAssessment` link করে)। গ্রহণযোগ্য, তবে re-assessment ধারণাগতভাবে শুধু একটা
   নতুন `TriageAssessment`; আর কোনো reassessment-only টেবিল যোগ করবেন না।

---

## 4. Portability note (ছোট বনাম বড় হাসপাতাল)

nullable FK গুলো (`BayId`, `RoomId`, `DoctorId`, `TriageCategoryId`) ই module কে
যেকোনো হাসপাতালে মানিয়ে যেতে সাহায্য করে:

- **ছোট ক্লিনিক:** `BayId` / `RoomId` null রাখুন, শুধু `RoomNumber` text ব্যবহার করুন —
  কোনো bed-management master লাগবে না।
- **বড় হাসপাতাল:** bed-level tracking এর জন্য পুরো `FACILITY` chain
  (`Building → Floor → Room → RoomUnit`) populate করুন।

Phase on/off আর lookup list (Arrival Mode, Disposition Type) বিদ্যমান
`Branch` + `GeneralConfig` infrastructure এর ওপর চলে — কোনো EMERG-specific
settings টেবিল লাগে না।

---

## 5. যা আমরা করি নাই (এবং কেন)

- `EmergencyPatient` বা duplicate column **drop করি নাই** — এতে একটা live feat branch এ
  migration + repo + UoW + controller + views ছুঁতে হতো (risk > benefit)।
- nurse-service এর জন্য একটা `EmergencyServiceUsage` টেবিল **যোগ করি নাই** — ওই phase
  বানানোর সময় `EdOrder` (`OrderType = NurseService`) reuse করব।
