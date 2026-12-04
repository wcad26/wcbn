# Admin portal overhaul and payment confirmations

## 1. Three tracks everywhere
- Entrepreneur, Investor and Mentor are labelled and filtered separately on Overview, Members, Applications, Ventures and Finance (one shared track switch and badge).
- Overview shows separate Investor and Mentor totals and chart series.

## 2. Applications
- Shortcut for mentors waiting for validation (no fee, portal locked until decided).
- Shortcut to Finance for paid applicants waiting for their fee payment.

## 3. Finance
- Three direct sections: To verify, Invoices (flat, searchable by invoice number or member), Payments.
- Transaction details: payment facts, the member's uploaded confirmation, Validate or Decline with a reason.
- Invoice details: the invoice, its payments, and "Record payment" for money received outside the portal.
- Track filter (entrepreneurs / investors), status, period, export, new invoice.

## 4. Payment confirmation per instalment
- Members upload a screenshot or document (image or PDF, up to 10 MB) against each unpaid instalment, on the registration page and on Fees.
- The file is stored privately; finance opens it in the transaction details.
- An instalment under review cannot receive a second upload; after a decline the member sees the reason and can upload again.

## 5. Events
- "Webinar / online meeting link" with meeting ID and passcode in event creation, with a test link.
- Members get a "Connect to Meeting" button on event cards and the event page.

## 6. Fixed filter bar
- The filter bar stays under the header on Overview, Members, Applications, Ventures and Finance; the page scrolls beneath it.

## Technical details
- `resolveMemberTrack`, `proofState`, `canUploadProof`, `validateProofFile` in `src/lib/fees.ts`; `meetingLink` in `src/lib/wcbn-content.ts`.
- `TrackBadge` / `TrackFilter` in `src/components/wcbn/track.tsx`; `AdminFilterBar` in `admin-page.tsx`; `PaymentProofDialog` in `payment-proof-dialog.tsx`.
- Storage policy "WCBN finance read payment proofs": `finance.view` may read `wcbn-documents/<user>/payments/*`.
- Payments are validated only through `wcbn_confirm_payment`.
