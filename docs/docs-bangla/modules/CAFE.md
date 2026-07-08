# CAFE — Café / Restaurant Management

**Module code:** `CAFE`
**Area folder:** [HMS.Web/Areas/CAFE/](../../HMS.Web/Areas/CAFE/)
**Sidebar group:** *Café Management* · icon `fa fa-cutlery` · order `16`
**Status:** 🟡 ~15% — stub controllers; POS + KDS prototype লাইভ

---

## 1. সংক্ষিপ্ত পরিচিতি

CAFE হাসপাতালের food & beverage অপারেশন চালায় — staff cafeteria (subsidy সহ), doctor's lounge (FT doctor-দের জন্য ফ্রি), visitor snack counter, এবং IPD patient (diet-aware) ও attendant-দের room delivery। এটি একটি touch-optimised **POS**, cook-দের জন্য একটি **Kitchen Display System (KDS)**, ingredient inventory থেকে recipe/BOM-driven auto-deduction, এবং [ACC](ACC.md)-এ post করা একটি cashier day-close একসাথে যুক্ত করে।

প্রধান ব্যবহারকারী: Café Manager, Cashier, Cooks, Runners। কোনো নির্দিষ্ট RBAC role নেই — Admin + custom role-এর মাধ্যমে অ্যাক্সেস দেওয়া হয়।

---

## 2. মেনু ও সাবমেনু

```
Café Management (CAFE)
├── Dashboard                           → /CAFE/CafeDashboard
├── Menu & POS
│   ├── Cafe Menu                       → /CAFE/CafeMenu
│   └── Cafe Orders                     → /CAFE/CafeOrders
├── Inventory
│   └── Cafe Inventory                  → /CAFE/CafeInventory
├── Billing
│   └── Cafe Billing                    → /CAFE/CafeBilling
└── Insights
    └── Reports                         → /CAFE/CafeReports
```

### URL রেফারেন্স

| Route | Page | কীসের জন্য |
|-------|------|---------------|
| `/CAFE/CafeDashboard` | Dashboard | Café Manager-এর command screen — ৬টি KPI (Orders, Sales, Staff Meals, Margin, Wastage, Low Stock); per-outlet performance + top-5 items। |
| `/CAFE/CafeMenu` | Menu Management | Breakfast / Lunch / Dinner / Snacks / Beverages tab সহ ৪টি outlet জুড়ে ১৪২+ menu item; price + cost + margin + ingredients + dietary tags। |
| `/CAFE/CafeOrders` | Live Orders + POS | outlet জুড়ে real-time order stream; subsidy calc সহ touch POS এবং confirm-এ KOT print; kitchen-এর জন্য KDS। |
| `/CAFE/CafeInventory` | Ingredient Inventory | ২১৮+ SKU (medical IMS থেকে আলাদা); [SCM](SCM.md)-এ indent; wastage log। |
| `/CAFE/CafeBilling` | Cafe Billing | payment-mode breakdown, cash-count tally, variance banner, [ACC](ACC.md) CV তৈরি করা handover সহ day-close। |
| `/CAFE/CafeReports` | Reports | ১২টি report — Daily Sales, Cashier Handover, Item Ranking, Cost & Margin, Wastage, Inventory Valuation, Subsidy, Doctor Lounge Usage, P&L। |

---

## 3. পারমিশন

| Slug | Scope |
|------|-------|
| `cafe` | Module root |
| `cafe.menu` | Menu Management |
| `cafe.order` | POS + Orders |
| `cafe.billing` | Day close + invoicing |

কোনো নির্দিষ্ট C# permission constant নেই।

---

## 4. অ্যাক্সেসসহ রোল

| Role | View | Add | Edit | Delete | নোট |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | পূর্ণ |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Café Manager (custom) | ✅ | ✅ | ✅ | ⛔ | **প্রধান** — configure + close |
| Cashier (custom) | ✅ | ✅ | 🟡 | ⛔ | POS + handover |

Slug pattern: `cafe`।

---

## 5. মূল ফিচার

- **4-outlet operations** — cafeteria, doctor's lounge, visitor snack counter, room delivery।
- subsidy-aware customer type (Staff / FT Doctor / Visitor / IPD) সহ **Touch POS** tablet।
- 15-min per-stage SLA timer + auto-escalation সহ **KDS 3-column** (New / Cooking / Ready)।
- **Recipe/BOM** প্রতি sale-এ inventory থেকে ingredient auto-deduct করে।
- time-of-day window সহ **Combo packages**।
- **Room delivery** diet-aware — order গ্রহণের আগে therapeutic diet যাচাই করে।
- **Staff meal subsidy** — 50% lunch, FT doctor ফ্রি, full-price override-এর জন্য payroll deduction।
- cash count, variance tally, CV generation সহ **Day close**।
- QR table-side + post-delivery SMS-এ NPS সহ **Customer feedback**।

---

## 6. ইউজার জার্নি (সম্পূর্ণ Workflow)

### Journey A — Walk-In Staff Meal

**Actors:** Staff → Cashier → Cook · **Trigger:** cafeteria counter-এ staff member · **Outcome:** Subsidised meal পরিবেশিত।

1. Staff `/CAFE/CafeOrders`-এ POS-এ card tap করে → [BDI](BDI.md)/[HRM](HRM.md) lookup-এর মাধ্যমে customer type স্বয়ংক্রিয়ভাবে Staff resolve হয়।
2. Cashier touch POS-এ cart তৈরি করে; subsidy (50%) auto-applied।
3. Payment mode — payroll deduction বা cash; receipt print; KOT KDS-এ যায়।
4. KDS New → Cooking → Ready দেখায়; cook advance করতে tap করে; runner ডেলিভারি করে।
5. Inventory recipe অনুযায়ী deduct হয়; margin গণনা হয়ে manager-এর dashboard-এ যায়।

### Journey B — FT Doctor Lounge (ফ্রি)

**Actors:** Doctor · **Trigger:** lounge counter-এ doctor · **Outcome:** Free meal পরিবেশিত; usage tracked।

1. Doctor-এর card → POS FT Doctor resolve করে → cart সব ₹0-তে rate করে (subsidy 100%)।
2. KOT fire করে; meal পরিবেশিত; usage `/CAFE/CafeReports` Doctor Lounge Usage-এ যায়।

### Journey C — IPD Room Delivery (diet-aware)

**Actors:** Runner + Attendant · **Trigger:** IPD patient বা attendant room-এ order করে · **Outcome:** Diet-compliant meal delivered; IPD charge post।

1. IPD patient MRN সহ `/CAFE/CafeOrders`-এ order উত্থাপিত।
2. সিস্টেম [PCARE](PCARE.md) / [PAMS](PAMS.md) থেকে therapeutic diet যাচাই করে; incompatible item block করে।
3. Cook প্রস্তুত করে; runner room-এ ডেলিভারি করে; confirmation scan।
4. IPD charge স্বয়ংক্রিয়ভাবে [ACARE](ACARE.md) patient bill-এ যায়; visitor order ডেলিভারিতে pay।

### Journey D — Cashier Day Close

**Actors:** Cashier → Manager · **Trigger:** End-of-shift · **Outcome:** accounts-এ CV post করা drawer handover।

1. Cashier `/CAFE/CafeBilling`-এ → payment mode অনুযায়ী day-close summary auto-calculated।
2. Physical cash গণনা; variance banner green/yellow/red দেখায়।
3. Handover submit → [ACC](ACC.md)-এ CV তৈরি; supervisor co-sign।
4. Day locked; পরবর্তী shift fresh till দিয়ে খোলে।

### Journey E — Wastage Log

**Actors:** Kitchen Lead · **Trigger:** Unsold item ফেলে দেওয়া · **Outcome:** reason + cost সহ Wastage রেকর্ড।

1. Shift-এর শেষে `/CAFE/CafeInventory` wastage log entry → item + qty + reason (expired / overproduction / damage)।
2. Cost গণনা; target-এর উপরে trending হলে forecast recommendation adjustment trigger করে।
3. Wastage মাসিক trend সহ `/CAFE/CafeReports`-এ যায়।

### Journey F — Indent → SCM Replenishment

**Actors:** Café Manager · **Trigger:** Ingredient reorder point-এর নিচে · **Outcome:** [SCM](SCM.md)-এ PR উত্থাপিত; goods delivered।

1. `/CAFE/CafeInventory` reorder point + 7-day forecast-এর ভিত্তিতে indent auto-suggest করে।
2. Manager indent অনুমোদন করে → [SCM](SCM.md)-এ PR; perishable cash & carry ব্যবহার করতে পারে।
3. [SCM](SCM.md) PO উত্থাপন করে; ডেলিভারিতে GRN; stock আবার café inventory-তে ফিরে আসে।

### Journey G — Menu Performance Review (মাসিক)

**Actors:** Café Manager · **Trigger:** Month-end review · **Outcome:** Menu যৌক্তিকীকরণ; poor seller সরানো হয়।

1. `/CAFE/CafeReports` Item Sales Ranking + Cost & Margin report।
2. Low-volume low-margin item flag হয়; `/CAFE/CafeMenu`-এ menu prune করা হয়।
3. নতুন item pilot করা হয়; combo package tweak করা হয়।

---

## 7. সম্পর্কিত মডিউল

- [ACARE](ACARE.md) — IPD patient charging।
- [PAMS](PAMS.md) / [PCARE](PCARE.md) — room delivery-র জন্য therapeutic diet check।
- [SCM](SCM.md) — raw material procurement।
- [IMS](IMS.md) — medical IMS থেকে আলাদা কিন্তু একই pattern।
- [ACC](ACC.md) — day close থেকে daily CV; vendor bills।
- [HRM](HRM.md) — subsidy-র জন্য staff eligibility।
- [BDI](BDI.md) — POS-এ staff ID card swipe।
- [CRM](CRM.md) — feedback ও complaint routing।

---

## 8. রেফারেন্স ডক

- Menu structure: [HMS.Web/docs/all/CAFE_Menu_Structure.md](../../HMS.Web/docs/all/CAFE_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/CAFE_Task_List.md](../../HMS.Web/docs/all/CAFE_Task_List.md)
- Prototype: [HMS.Web/docs/all/CAFE_Prototype.html](../../HMS.Web/docs/all/CAFE_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#cafe--caf--restaurant-management)
