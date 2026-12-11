# Setup and Launch Operations

1. Use the existing Supabase project `ekhaya-commerce-platform` (`itxxnhcjjiynrmivexcb`). Do not create a new Supabase project for the Owner Portal.
2. Apply the portal migration to that project only after it has been tested in an isolated development branch or reviewed migration workflow.
3. Add `owner_portal` to the Supabase API exposed schemas only if the browser-side profile read requires it. Keep audit, integration and account-link tables inaccessible to browser roles.
4. Provision the initial owner profile for the existing Ekhaya Technologies owner account through a controlled database-admin process. Do not enable public self-registration.
5. Add the existing project's Supabase URL and publishable/anon key to the dedicated Vercel project. Keep the service-role key server-only and use it only for narrowly scoped server operations.
6. Connect this repository to a dedicated Vercel project. Do not deploy until the exact commit and target receive explicit approval.
7. Add `portal.ekhayatech.co.za` to that project and configure DNS only after confirming the deployment target and receiving approval.
8. Configure the Hub summary API credential only after the Hub endpoint is implemented and reviewed.
9. Verify authorization, audit logging, integration failure isolation and no cross-product data leakage before production launch.

Never paste secrets into GitHub, source code, browser-visible environment variables or chat.
