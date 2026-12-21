# SRR Fashions v4 local demo

Use Node 22.12+ and running local PostgreSQL. In backend/.env set DEMO_DATABASE_URL=postgres://USER:PASSWORD@127.0.0.1:5432/postgres with local credentials or use an existing local DATABASE_URL without query parameters. The user needs database creation privileges or a separate empty database named srr_fashions_demo owned by that user. Sample data loads once. Edits persist.

Run from the extracted root.

```sh
cd SRR-Fashions-React
npm ci
cd ../backend
npm ci
npm run demo
```

Open http://127.0.0.1:3000 as buyer@example.test and http://127.0.0.1:3000/#/admin as admin@example.test in separate browser profiles. Both use SrrDemo!2026. Keep this server local. Stop with Ctrl+C.

Use Admin → Products → Edit for direct HTTP or HTTPS image URLs. Use HTTPS in production. Add an item, apply SAVE100 and simulate failure then success on the same order. For manual UPI enter a fictional unique 12-digit reference and review it under Admin → Payments. Never send money. SMS and gateway responses are simulated.

Use npm start in backend for the regular API without the simulator. Keep LIVE_PAYMENT_TEST_MODE=false. Blank Cashfree keys disable gateway checkout. With no configured payment method checkout is blocked. Test sandbox credentials and HTTPS callbacks before going live. Rebuild React with your deployment settings after demo mode.

# SRR Fashions storefront

Use Node 22.12+ and PostgreSQL. Keep your existing backend environment, database and uploaded product images. This package includes source and an example configuration only.

## Backend

From the project root in a new installation

```sh
cd backend
npm ci
cp .env.example .env
```

Set DATABASE_URL to your database and JWT_SECRET to a long random value in backend/.env. For a new database, create the empty database first. Run the migrations on a backup or staging copy before updating an existing installation.

```sh
npm run migrate
npm start
```

The API listens on port 3000. A new database has no products. Use existing inventory or populate categories, active products, images and stocked variants through the admin API. The campaign images are editorial and open the collection. They are never used as order items.

## React storefront

In a second terminal from the root

```sh
cd SRR-Fashions-React
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies /api and /uploads to the backend. For separate hosting set VITE_API_URL in .env.local to your backend origin, for example https://api.srrfashions.in. Run npm test and npm run build. Publish dist at the site root. For same-origin hosting configure the reverse proxy for /api and /uploads. Allow your frontend origin in backend/src/app.js.

## Checkout

Set Cashfree sandbox credentials on the server. Match CASHFREE_API_VERSION to the merchant account. The storefront reads Cashfree mode from the backend payment settings. Use the sandbox gateway URL and sandbox keys together. For production switch the backend URL and keys together. Set FRONTEND_URL and BACKEND_URL to the public HTTPS origins without trailing slashes. Keep the payment-return.html file in dist. Configure the Cashfree webhook at /api/cashfree/webhook. Never put secret keys in Vite variables.

Sign in or register when adding the first item. The cart is stored on the server. Guest wishlists are stored in this browser and merge into the customer account at sign-in. Signed-in changes are saved in PostgreSQL and loaded at sign-in or reload. The UPI checkout route creates a Cashfree session. Gateway session creation errors roll back the local transaction. Check Account before retrying after a connection loss. Only the backend payment status confirms payment. The checkout quote and the final order use the same backend price, discount and shipping calculations. The current rule is ₹50 below ₹999 after discounts.

## Updating the previous package

Back up your database and uploads, retain your real backend .env, then run npm ci and npm run migrate in backend before starting the updated API. Run the new 20261219010000_store_features migration before serving v3. It adds customer_wishlist and the courier fields on orders. The earlier compatibility migration adds payment notes and referral reward timestamps and allows disabled referrals. Use npm run build in SRR-Fashions-React after installing dependencies. Serve index.html as the fallback for frontend paths while preserving /api, /uploads and payment-return.html.

## Staff portal

Open /#/admin or /admin. The admin tools from the supplied project are separate from the customer UI and load only on admin routes. Use your existing ADMIN login. On an empty database set ADMIN_EMAIL and ADMIN_PASSWORD (12 or more characters) in the backend environment and run npm run seed:admin once. Remove the bootstrap password from the environment afterwards. The optional sample seed is for disposable development databases only.

Manage listings and available variants in Products. Record lookup opens full order and customer information, product image upload, image ordering, variant operations and inventory reports. The campaign and lookbook art remains editorial. Active home and offer banners appear beneath the hero. Product and category links support /product/{slug} and /category/{slug}.

## Payments, referrals and messaging

Cashfree checkout uses the server's payment settings. A signed-in customer returns to Account for payment status. Both legacy Cashfree GET routes now require a bearer token for the order owner or an administrator. The React app uses the authenticated customer order status API. The Cashfree webhook uses CASHFREE_CLIENT_SECRET for signature validation. Cancelling a paid order preserves payment history and does not issue a refund. Reconcile refunds separately with the provider.

Manual UPI is off by default. Set ENABLE_MANUAL_UPI=true, UPI_ID and UPI_PAYEE_NAME to enable it. UPI_QR_IMAGE_URL is optional. Review proof in Payments before approval. Offers, coupons and referral rewards are selectable individually. Share referral links from Account.

SMS_PROVIDER_MODE=mock is the default. For live SMS configure your provider and template settings. Delivery reports use POST /api/admin/sms/webhooks/smslocal. Configure the sender or a trusted relay to supply X-SMS-Webhook-Secret matching SMS_WEBHOOK_SECRET. Admin bearer authentication also works. Live provider delivery and callback compatibility require a separate test with your account.

## Test evidence

API-Coverage.md lists the routes exercised on isolated PostgreSQL databases. External Cashfree and SMS responses were simulated. The report covers local success paths and selected errors. It does not establish production readiness, provider approval, concurrent-checkout safety or full browser compatibility.

## Version 3

Run npm run migrate from backend with the intended DATABASE_URL before starting the API. Keep your existing .env and uploads. No new provider or credential is required for these nine endpoints.

- Account wishlists save each product and colour. A guest can add favourites before signing in. Clear bag removes only the signed-in customer's cart lines after confirmation.
- Checkout requests a fresh quote when a discount changes. A quote validates inventory and calculates totals without creating orders or reserving stock. The server checks the expected total at checkout.
- Admin → Offers creates or edits promotions. Disable one by clearing Active and saving. Overlapping active periods for one offer type are rejected. The customer sees eligible offers in Checkout → Available coupons and offers. Existing backend usage limits for SPECIAL offers are retained.
- Admin → Orders → Parcel tracking lets staff save courier, number and an optional HTTPS tracking link after confirmation. Customers see these under Account → My orders → Order details. Shipping status remains a separate action. No courier booking, provider polling or automatic refund is included.

### Integration tests

From backend use a fresh empty PostgreSQL database named srr_test for each run. Set TEST_DATABASE_URL to its connection string. These tests insert fixtures. Never point the test environment at your store database.

```sh
DATABASE_URL="$TEST_DATABASE_URL" npm run migrate
node --test tests/features.test.cjs
```

Run npm test and npm run build from SRR-Fashions-React. See API-Coverage.md in the project root for details.
