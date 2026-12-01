# Invoice Tolerance Standard Operating Procedure (SOP-01)

## Purpose
This SOP defines the rules for processing invoices where the unit price differs from the Purchase Order (PO) price.

## Scope
Applies to all Accounts Payable staff and Finance team members processing invoices against POs.

---

## Tolerance Rules

### Rule 1: Auto-Approval (≤ 2% unit price variance)
- If the unit price on the invoice differs from the PO unit price by **2% or less**, the invoice is **automatically approved** without escalation.
- No manual review required.
- **Example:** PO unit price = ₹1,000; Invoice unit price = ₹1,019 → Variance = 1.9% → Auto-approved.

### Rule 2: Operations Manager Approval Required (> 2% variance OR > ₹10,000 absolute difference)
- Either condition independently triggers escalation — both do not need to be true simultaneously.
- **Condition A:** Unit price variance exceeds **2%**
- **Condition B:** Absolute price difference exceeds **₹10,000** per unit
- Action: Place invoice on hold and route to the **Operations Manager** for review and approval.
- **Example A:** PO = ₹5,000; Invoice = ₹5,250 → 5% variance → Escalate to Operations Manager.
- **Example B:** PO = ₹2,00,000; Invoice = ₹2,11,000 → 5.5% variance AND ₹11,000 diff → Escalate.
- **Example C:** PO = ₹5,00,000; Invoice = ₹5,06,000 → 1.2% variance but ₹6,000 diff → ₹6,000 < ₹10,000 → Auto-approved (variance ≤ 2%).
- **Example D:** PO = ₹5,00,000; Invoice = ₹5,15,000 → 3% variance AND ₹15,000 diff → Both thresholds breached → Escalate.

### Rule 3: Missing GSTIN — Immediate Hold
- If the vendor invoice does **not contain a valid GSTIN** (Goods and Services Tax Identification Number), the invoice must be placed on **immediate hold** regardless of price variance.
- Payment must not be processed until GSTIN is verified and updated by the vendor.
- The vendor must be notified within **24 hours** of receiving an invoice without a valid GSTIN.
- Operations Manager approval does not override a GSTIN hold.

---

## Escalation Process
1. Set invoice status to **"Pending Approval"** in the system.
2. Send escalation email to Operations Manager with:
   - Invoice number and vendor name
   - PO unit price vs Invoice unit price
   - Variance percentage and absolute difference
3. Operations Manager must approve or reject within **2 business days**.
4. If not actioned in 2 business days, escalate to the Finance Head.

## Exceptions
- No exceptions to the GSTIN hold rule under any circumstances.
- Operations Manager may approve variances above threshold with documented written justification.
- Finance Head approval required if variance exceeds ₹1,00,000.
