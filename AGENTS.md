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

- Marketplace routes use a shared Query cache and server functions; the marketplace parent renders only Outlet so detail routes remain independent.
- Guardian records live under the managed authenticated layout; moderation and ledger actions always validate the admin role server-side.
- Guardian exports use only authenticated, owner-scoped Query data and escape portfolio HTML and spreadsheet cells to prevent exported content execution.
- Use Nitro's Vercel preset only when VERCEL=1; preserve the Lovable target for managed builds so both hosts retain server functions.
- Textile club copy and activity lists are sourced from existing programs rows; shared programme Query data connects public pages, booking choices and admin edits without a parallel content store.
- Public visual treatments use shared semantic tokens and site-shell styles; photographic headers reuse existing local assets so presentation changes do not alter data or workflows.
- Shop and Marketplace category availability is independently persisted; marketplace server checks and database triggers enforce availability for creations and purchases, while owner/admin reads remain intact.
- Public image proxy eligibility is decided by shared pure helpers and focused tests, so gallery publication and seller-folder ownership stay consistent across handlers.
