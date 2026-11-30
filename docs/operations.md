# Setup and Launch Operations

1. Create a dedicated Supabase project named `ekhaya-technologies-portal` in the existing Ekhaya organization.
2. Confirm region, backups, access controls and project ownership.
3. Apply `supabase/migrations/0001_portal_foundation.sql` only to that new project.
4. Create the initial owner identity through a controlled enrollment process. Do not make public self-registration available.
5. Add portal-only Supabase environment variables to a dedicated Vercel project.
6. Connect this repository to the dedicated Vercel project.
7. Add `portal.ekhayatech.co.za` to that project and configure DNS only after confirming the deployment target.
8. Configure separate product-summary API credentials after Hub and Price Checker endpoints are implemented and reviewed.
9. Verify authorization, audit logging, integration failure isolation and no cross-product data leakage before production launch.

Never paste secrets into GitHub, source code, browser-visible environment variables or chat.
