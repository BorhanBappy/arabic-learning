# CAFE — Café / Restaurant Management

**Module code:** `CAFE`
**Area folder:** [HMS.Web/Areas/CAFE/](../../HMS.Web/Areas/CAFE/)
**Sidebar group:** *Café Management* · icon `fa fa-cutlery` · order `16`
**Status:** 🟡 ~15% — stub controllers; POS + KDS prototype live

---

## 1. Overview

CAFE runs the hospital's food & beverage operations — staff cafeteria (with subsidy), doctor's lounge (free for FT doctors), visitor snack counter, and room delivery to IPD patients (diet-aware) and attendants. It pairs a touch-optimised **POS**, a **Kitchen Display System (KDS)** for cooks, a recipe/BOM-driven auto-deduction from ingredient inventory, and a cashier day-close that posts to [ACC](ACC.md).

Primary users: Café Manager, Cashier, Cooks, Runners. No dedicated RBAC role — access granted via Admin + custom role.

---

## 2. Menu & Submenu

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

### URL Reference

| Route | Page | What it's for |
|-------|------|---------------|
| `/CAFE/CafeDashboard` | Dashboard | Café Manager's command screen — 6 KPIs (Orders, Sales, Staff Meals, Margin, Wastage, Low Stock); per-outlet performance + top-5 items. |
| `/CAFE/CafeMenu` | Menu Management | 142+ menu items across 4 outlets with tabs Breakfast / Lunch / Dinner / Snacks / Beverages; price + cost + margin + ingredients + dietary tags. |
| `/CAFE/CafeOrders` | Live Orders + POS | Real-time order stream across outlets; touch POS with subsidy calc and KOT print on confirm; KDS for kitchen. |
| `/CAFE/CafeInventory` | Ingredient Inventory | 218+ SKUs (separate from medical IMS); indent to [SCM](SCM.md); wastage log. |
| `/CAFE/CafeBilling` | Cafe Billing | Day-close with payment-mode breakdown, cash-count tally, variance banner, handover creating [ACC](ACC.md) CV. |
| `/CAFE/CafeReports` | Reports | 12 reports — Daily Sales, Cashier Handover, Item Ranking, Cost & Margin, Wastage, Inventory Valuation, Subsidy, Doctor Lounge Usage, P&L. |

---

## 3. Permissions

| Slug | Scope |
|------|-------|
| `cafe` | Module root |
| `cafe.menu` | Menu Management |
| `cafe.order` | POS + Orders |
| `cafe.billing` | Day close + invoicing |

No dedicated C# permission constants.

---

## 4. Roles with Access

| Role | View | Add | Edit | Delete | Notes |
|------|:---:|:---:|:---:|:---:|-------|
| SuperAdmin | ✅ | ✅ | ✅ | ✅ | Full |
| Admin | ✅ | ✅ | ✅ | ⛔ | — |
| Café Manager (custom) | ✅ | ✅ | ✅ | ⛔ | **Primary** — configure + close |
| Cashier (custom) | ✅ | ✅ | 🟡 | ⛔ | POS + handover |

Slug pattern: `cafe`.

---

## 5. Key Features

- **4-outlet operations** — cafeteria, doctor's lounge, visitor snack counter, room delivery.
- **Touch POS** tablet with subsidy-aware customer type (Staff / FT Doctor / Visitor / IPD).
- **KDS 3-column** (New / Cooking / Ready) with 15-min per-stage SLA timer + auto-escalation.
- **Recipe/BOM** auto-deducts ingredients from inventory on each sale.
- **Combo packages** with time-of-day windows.
- **Room delivery** diet-aware — checks therapeutic diet before accepting order.
- **Staff meal subsidy** — 50% lunch, FT doctors free, payroll deduction for full-price overrides.
- **Day close** with cash count, variance tally, CV generation.
- **Customer feedback** via QR table-side + post-delivery SMS with NPS.

---

## 6. User Journeys (Full Workflow)

### Journey A — Walk-In Staff Meal

**Actors:** Staff → Cashier → Cook · **Trigger:** Staff member at cafeteria counter · **Outcome:** Subsidised meal served.

1. Staff taps card on POS at `/CAFE/CafeOrders` → customer type auto-resolves Staff via [BDI](BDI.md)/[HRM](HRM.md) lookup.
2. Cashier builds cart on touch POS; subsidy (50%) auto-applied.
3. Payment mode — payroll deduction or cash; receipt prints; KOT sent to KDS.
4. KDS shows New → Cooking → Ready; cook taps to advance; runner delivers.
5. Inventory deducts per recipe; margin computed and feeds manager's dashboard.

### Journey B — FT Doctor Lounge (free)

**Actors:** Doctor · **Trigger:** Doctor at lounge counter · **Outcome:** Free meal served; usage tracked.

1. Doctor's card → POS resolves FT Doctor → cart rates all at ₹0 (subsidy 100%).
2. KOT fires; meal served; usage feeds `/CAFE/CafeReports` Doctor Lounge Usage.

### Journey C — IPD Room Delivery (diet-aware)

**Actors:** Runner + Attendant · **Trigger:** IPD patient or attendant orders to room · **Outcome:** Diet-compliant meal delivered; IPD charge posts.

1. Order raised on `/CAFE/CafeOrders` with IPD patient MRN.
2. System checks therapeutic diet from [PCARE](PCARE.md) / [PAMS](PAMS.md); blocks incompatible items.
3. Cook prepares; runner delivers to room; confirmation scan.
4. IPD charges auto-flow to [ACARE](ACARE.md) patient bill; visitor orders pay on delivery.

### Journey D — Cashier Day Close

**Actors:** Cashier → Manager · **Trigger:** End-of-shift · **Outcome:** Drawer handover with CV posted to accounts.

1. Cashier on `/CAFE/CafeBilling` → day-close summary by payment mode auto-calculated.
2. Physical cash counted; variance banner shows green/yellow/red.
3. Handover submitted → CV created in [ACC](ACC.md); supervisor co-signs.
4. Day locked; next shift opens fresh till.

### Journey E — Wastage Log

**Actors:** Kitchen Lead · **Trigger:** Unsold items discarded · **Outcome:** Wastage recorded with reason + cost.

1. End of shift `/CAFE/CafeInventory` wastage log entry → item + qty + reason (expired / overproduction / damage).
2. Cost computed; trending above target triggers forecast recommendation adjustment.
3. Wastage feeds `/CAFE/CafeReports` with monthly trend.

### Journey F — Indent → SCM Replenishment

**Actors:** Café Manager · **Trigger:** Ingredient below reorder point · **Outcome:** PR raised to [SCM](SCM.md); goods delivered.

1. `/CAFE/CafeInventory` auto-suggests indent based on reorder point + 7-day forecast.
2. Manager approves indent → PR to [SCM](SCM.md); perishables can use cash & carry.
3. [SCM](SCM.md) raises PO; GRN on delivery; stock lands back in café inventory.

### Journey G — Menu Performance Review (monthly)

**Actors:** Café Manager · **Trigger:** Month-end review · **Outcome:** Menu rationalised; poor sellers removed.

1. `/CAFE/CafeReports` Item Sales Ranking + Cost & Margin reports.
2. Low-volume low-margin items flagged; menu pruned on `/CAFE/CafeMenu`.
3. New items piloted; combo packages tweaked.

---

## 7. Related Modules

- [ACARE](ACARE.md) — IPD patient charging.
- [PAMS](PAMS.md) / [PCARE](PCARE.md) — therapeutic diet check for room delivery.
- [SCM](SCM.md) — raw material procurement.
- [IMS](IMS.md) — separate from medical IMS but same pattern.
- [ACC](ACC.md) — daily CV from day close; vendor bills.
- [HRM](HRM.md) — staff eligibility for subsidy.
- [BDI](BDI.md) — staff ID card swipe at POS.
- [CRM](CRM.md) — feedback and complaints routing.

---

## 8. Reference Docs

- Menu structure: [HMS.Web/docs/all/CAFE_Menu_Structure.md](../../HMS.Web/docs/all/CAFE_Menu_Structure.md)
- Task list: [HMS.Web/docs/all/CAFE_Task_List.md](../../HMS.Web/docs/all/CAFE_Task_List.md)
- Prototype: [HMS.Web/docs/all/CAFE_Prototype.html](../../HMS.Web/docs/all/CAFE_Prototype.html)
- Menu index: [HMS.Web/docs/HMS_All_Modules_Menu_Overview.md](../../HMS.Web/docs/HMS_All_Modules_Menu_Overview.md#cafe--caf--restaurant-management)
