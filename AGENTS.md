<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## WCBN membership tracks
- A category's track comes from `wcbn_membership_categories.applicant_type` (`business` → entrepreneur, `professional` → investor, `mentor` → mentor); read it through `getCategoryTrack` / `isMentorCategory` in `src/lib/fees.ts`, never from a form answer. Why: the form, fee and admission path all hang off the chosen category.
- Mentor categories carry no fee: they submit through the `wcbn_submit_mentor_application` RPC (no invoice) and stay `submitted` until leadership validates in `/admin/applications`. Paid tracks activate through `wcbn_confirm_payment`. Why: mentors must never be auto-activated.
- `wcbn_applications` has no `category_id` column; the chosen category is `applicant_data.category_id` (mirrored to `wcbn_members.category_id` on submission).

## WCBN learning
- Course content is never uploaded: lessons store the YouTube / Drive / Docs link and `resolveContent` in `src/lib/learning.ts` turns it into the in-portal player address. Why: media stays on third-party hosts but plays inside the app; add a new host there, not in a page.
- Lesson completion is written only by the `wcbn_complete_lesson` and `wcbn_submit_quiz` RPCs (members have no write policy on `wcbn_lesson_progress`), and quiz answers are read only through `wcbn_get_quiz`. Why: completion, the in-order rule and quiz marking must not be forgeable from the browser.
- Who may take a course is decided by `wcbn_can_access_course` (published + member's track in `audience`, or a row in `wcbn_course_assignments`); `wcbn_member_track` mirrors `getCategoryTrack`, so change both together.

## WCBN invoices
- Invoice numbers (`WCBN-INV-<YY>-<n>`) are assigned only by the `wcbn_invoices_number` insert trigger; never send `invoice_number` on insert. Why: one sequential series per year across onboarding and leadership-issued invoices.
- A fee covers the financial (calendar) year, extended to the end of the next year from the cutoff month: `wcbn_fee_cover_period` (SQL) and `feeCoverPeriod` in `src/lib/fees.ts` mirror each other, so change both together.
- A Flutterwave `tx_ref` is the invoice number or `<invoice number>-<suffix>`; match it exactly or with the trailing dash, never by bare prefix. Why: `WCBN-INV-26-1` is a prefix of `WCBN-INV-26-10`.
- The billed currency is the member's regional currency only when the category has a fee in it; otherwise the category's configured fee is billed unconverted: `billingFee` in `src/lib/fees.ts` mirrors `wcbn_create_onboarding_invoices`, so change both together. Why: every member must be able to pay into the configured account; never convert with exchange rates.
- Invoice account details go through `accountsForCurrency` (accounts for the invoice currency, or all when none match).
- The `wcbn_members` insert policy checks ownership of the WCA member record, never its status. Why: registration eligibility must not depend on WCA membership status.

## WCBN portal per track
- The signed-in member's track is `identity.wcbnMember.track` (from `memberTrack` in `src/lib/wcbn.ts`); menus and track-specific pages branch on it, never on `member_type`. Why: investors and mentors share `member_type` but need different portals.
- Investors use `investorLinks` / `investorBottomLinks` in `portal-shell.tsx`; `/portal/jobs` shows the read-only `JobBoard` for them and the posting tools for others.

## WCBN funds
- Leadership (`finance.manage`) owns `wcbn_funds` and decides subscriptions in `/admin/funds`; investors only read funds that are open or closed.
- Investors write `wcbn_fund_subscriptions` only through the `wcbn_subscribe_to_fund` / `wcbn_cancel_fund_subscription` RPCs (no member write policy). Why: track, fund status, minimum and the pending-only cancel rule must not be forgeable from the browser.
- Only `confirmed` subscriptions count as invested (`confirmedAmount` in `src/lib/portfolio.ts`); a subscription's currency is its fund's.

## WCBN admin and payment confirmations
- Leadership pages read a member's track through `resolveMemberTrack` and show it with `TrackBadge` / `TrackFilter` (`src/components/wcbn/track.tsx`); never the two-way `resolveMemberArchetype`. Why: investors and mentors are separate tracks.
- Page filters go in `AdminFilterBar` as a direct child of the page column, never inside a card with `overflow-hidden`. Why: it must stay fixed under the header.
- A payment confirmation is a `wcbn_payments` row (`status: pending`, `proof_url` = path under `<user id>/payments/` in `wcbn-documents`) created by `PaymentProofDialog`; `proofState` / `canUploadProof` decide when a member may upload.
- Finance settles invoices only through the `wcbn_confirm_payment` RPC (validate or record payment), never by updating `wcbn_invoices` directly. Why: activation and renewal dates live in the RPC.
- Meeting buttons use `meetingLink` (`src/lib/wcbn-content.ts`), never the raw `virtual_url`.

