# NADIE-MARKETPLACE

Responsive marketplace prototype for Dar es Salaam. The storefront includes sample products, search, category filters, cart, seller listings, checkout and order history. With the Supabase setup below, accounts, shared seller listings and unpaid order requests use the NADIE AI project.

## Current limits

- Mobile-money choices are simulations. Orders are recorded as `awaiting_payment` / `unpaid`; this site does not charge a customer or book a courier.
- Static sample products are previews and cannot be ordered in shared mode. Shared ordering works for active seller listings.
- Shared order records contain the buyer name, phone, delivery area and address. The checkout asks the buyer before sending these details to NADIE and the relevant seller.
- Email sign-in uses Supabase Auth magic links. The project must allow the GitHub Pages site URL as an authentication redirect.
- No payment provider, courier API, image upload, refunds, seller payouts or customer support workflow is connected.

## Connect the NADIE AI Supabase project

The app points at project `tfnkdifmzsnjojzomrzx` and uses its public publishable key in `supabase-config.js`. This key is intended for browser use with RLS enabled. Never put a Supabase secret or `service_role` key in any public file.

1. Review `supabase/migrations/202612010001_marketplace_core.sql`. It creates marketplace-specific tables, enables RLS on each new table, adds access policies for marketplace data, and installs server-side seller and order functions. It does not edit existing tables or policies.
2. `supabase-config.js` already contains the project's browser-safe publishable key. Keep secret and `service_role` keys out of public files.
3. Supabase Auth now uses `https://daudipeter20091981-commits.github.io/nadie-marketplace/` as its site URL and allowed redirect URL.
4. Sign in to NADIE with the founder account. In Supabase Authentication → Users, copy that account's verified user UUID. Run this once in the SQL Editor, replacing the placeholder with that UUID:

   ```sql
   insert into marketplace_private.founders (user_id)
   values ('<VERIFIED_FOUNDER_USER_UUID>')
   on conflict (user_id) do nothing;
   ```

The founder UUID table is in a private schema and is not accessible to browser users. Founder access is checked by database functions and RLS; a user cannot promote their own account. Keep the UUID private. The founder controls listing visibility in the app and can change seller status with `marketplace_set_seller_status`. Existing Supabase policies remain untouched.

The `public` schema and the four marketplace tables are exposed to the Data API; the private founder registry is not. RLS controls access to marketplace rows. The app will continue to show the local prototype if Supabase is not configured.

## Run and check locally

This is a static site. Run `npm install` once to install dependencies, then `npm run dev` to start the local Vite preview, or open `index.html` directly. The GitHub Pages workflow deploys the root directory on pushes to `main`. Check JavaScript syntax with `npm run check`. The repository has no package-based automated test suite.

## Local preview mode

Without a configured Supabase client, seller listings and demo orders stay in the current browser's local storage. Use test details only. Never enter a PIN, OTP, or payment password.
