# Purchase Order Matching Guidelines (SOP-03)

## Purpose
Defines the 3-way matching process for Purchase Orders (PO), Goods Receipt Notes (GRN), and Vendor Invoices, and specifies rules for partial deliveries and quantity mismatches.

## Scope
Applies to the Accounts Payable team, Warehouse/Receiving staff, and Procurement team.

---

## 3-Way Match Process

Every invoice must be matched against three documents before payment is approved:

| # | Document | Issued By | Confirms |
|---|---|---|---|
| 1 | **Purchase Order (PO)** | Buyer (OpsLedger) | What was ordered and at what price |
| 2 | **Goods Receipt Note (GRN)** | Warehouse/Receiving | What was physically received |
| 3 | **Vendor Invoice** | Supplier/Vendor | What is being billed |

All three must align within tolerance before payment is released. For price tolerance rules, refer to **SOP-01 (Invoice Tolerance SOP)**.

---

## Partial Deliveries

### Policy
- Partial deliveries are **allowed** and do not require a PO amendment.
- A vendor may raise an invoice for the **delivered quantity only** — not the full PO quantity.
- The PO remains open (status: "Partially Fulfilled") until all ordered quantities are received or the PO is explicitly closed.

### Processing Steps
1. Warehouse creates a **partial GRN** in the system for the actual received quantity.
2. Accounts Payable matches the invoice against the partial GRN (not the full PO quantity).
3. If quantities and prices align (within SOP-01 tolerance), the partial invoice proceeds for payment.
4. Remaining undelivered quantities stay open on the original PO — no new PO is required.

### Example
- PO: 100 units at ₹500/unit (Total PO value: ₹50,000)
- Delivery 1: 60 units → GRN created for 60 units → Invoice for ₹30,000 → Approved
- PO status: 60/100 fulfilled, 40 units still open
- Delivery 2: 40 units → GRN for 40 units → Invoice for ₹20,000 → Approved
- PO status: Fully fulfilled, PO closed

---

## Quantity Mismatch — Billed Quantity Exceeds Ordered PO Quantity

### Policy
If the quantity billed on the invoice **exceeds** the quantity on the original PO (or the open/remaining quantity on the PO), the invoice must be **automatically rejected**. This applies even if the per-unit price is within tolerance.

### Rejection and Resolution Process
1. Set invoice status to **"Rejected — Quantity Exceeded"**.
2. Notify the vendor of the rejection reason within **1 business day**, including:
   - The original PO quantity
   - The billed quantity
   - The excess quantity
3. To proceed, **one of the following** must occur:

   **Option A — PO Amendment:**
   - The original PO is amended to cover the higher quantity.
   - Required approvals for a PO amendment:
     - **Department Head** (cost centre owner) — always required
     - **Finance Controller** — required if the amendment value exceeds ₹25,000 OR increases the PO value by more than 10%
   - Once the amendment is approved, the vendor re-submits or the invoice is re-matched against the amended PO.

   **Option B — Revised Invoice:**
   - The vendor issues a corrected invoice for the original PO quantity only.
   - The excess quantity is treated as a separate transaction requiring a new PO if the goods were received.

### Escalation Timeline
- Vendor notified of rejection: within **1 business day**
- PO amendment request resolved: within **3 business days**
- If unresolved after 3 business days, escalate to Procurement Manager

---

## Duplicate Invoice Detection
- The system automatically flags invoices that share the same invoice number, vendor, and amount within any **90-day rolling window**.
- Flagged duplicates are placed on hold for **manual review** before any payment processing occurs.
- If confirmed as a duplicate, reject with reason code "Duplicate Invoice" and notify the vendor.

---

## Price Mismatch
For rules on unit price variance between the PO and the invoice, refer to **SOP-01: Invoice Tolerance SOP**.

---

## Related SOPs
- **SOP-01** — Invoice Tolerance SOP (price variance rules)
- **SOP-02** — Vendor Onboarding Policy (vendor status and verification)
