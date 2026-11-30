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
